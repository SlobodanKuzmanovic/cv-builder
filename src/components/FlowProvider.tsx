import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Editor } from '@tiptap/react'
import type { CvPage } from '../types'
import { MAX_PAGES } from '../lib/constants'
import { findLeafInPages } from '../lib/pages'
import { cloneLayout, findLeaf, nodeAtPath, pathTo } from '../lib/tree'
import {
  allLeaves,
  getFlowChains,
  joinChunks,
  posAtTextOffset,
  textLength,
  textOffsetAt,
  type FlowChain,
} from '../lib/flow'
import { frameKey, measureFrame, splitFlow, type FrameBox } from '../lib/flowLayout'
import { FlowContext, type FlowContextValue } from '../state/FlowContext'
import type { DocumentActions } from '../state/useCvDocument'

/** Block id → the part of its chain's text it shows. */
type Chunks = Record<string, string>

interface PendingCaret {
  headId: string
  /** Text offset in the whole flow (see lib/flow.ts). */
  offset: number
  /** Restore only once these chunks are on screen. */
  chunks: Chunks
}

interface FlowProviderProps {
  pages: CvPage[]
  actions: DocumentActions
  /** Shows a message to the user. */
  notify: (text: string) => void
  children: ReactNode
}

const sameChunks = (a: Chunks, b: Chunks) => {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

/** Where a block sits on its page, as fractions of the page (zoom-independent). */
function pageRect(blockId: string) {
  const el = document.querySelector(`.block[data-block-id="${CSS.escape(blockId)}"]`)
  const page = el?.closest('.page')
  if (!el || !page) return null
  const r = el.getBoundingClientRect()
  const p = page.getBoundingClientRect()
  return {
    left: (r.left - p.left) / p.width,
    right: (r.right - p.left) / p.width,
    top: (r.top - p.top) / p.height,
    bottom: (r.bottom - p.top) / p.height,
  }
}

/** The candidate that covers most of the same area of its page as `sourceId`, if any overlaps. */
function blockInSamePlace(sourceId: string, candidateIds: string[]): string | null {
  const source = pageRect(sourceId)
  if (!source) return null
  let best: string | null = null
  let bestArea = 0
  for (const id of candidateIds) {
    const r = pageRect(id)
    if (!r) continue
    const area =
      Math.max(0, Math.min(r.right, source.right) - Math.max(r.left, source.left)) *
      Math.max(0, Math.min(r.bottom, source.bottom) - Math.max(r.top, source.top))
    if (area > bestArea) {
      best = id
      bestArea = area
    }
  }
  return best
}

/**
 * Text flow between linked blocks: measures what fits in each block of a chain, gives each block
 * its part, joins edits back into the chain's first block, and keeps the caret in the right place
 * when text moves to another block while typing.
 */
export function FlowProvider({ pages, actions, notify, children }: FlowProviderProps) {
  // Keyed by the chains' block ids so typing (which changes `pages`) keeps the same chains object.
  const chainsKey = getFlowChains(pages)
    .map((chain) => chain.frameIds.join('>'))
    .join(' ')
  const chains = useMemo<FlowChain[]>(
    () =>
      chainsKey
        ? chainsKey.split(' ').map((ids) => {
            const frameIds = ids.split('>')
            return { headId: frameIds[0], frameIds }
          })
        : [],
    [chainsKey],
  )

  const [chunks, setChunks] = useState<Chunks>({})
  const chunksRef = useRef(chunks)
  const latest = useRef({ pages, chains, notify })
  const editors = useRef(new Map<string, Editor>())
  const pendingCaret = useRef<PendingCaret | null>(null)
  const layoutCache = useRef(new Map<string, { key: string; chunks: string[] }>())
  const [fontsVersion, setFontsVersion] = useState(0)

  useLayoutEffect(() => {
    latest.current = { pages, chains, notify }
  })

  const commitChunks = useCallback((next: Chunks) => {
    chunksRef.current = next
    setChunks(next)
  }, [])

  // Text measured before the fonts have loaded would be split in the wrong place.
  useEffect(() => {
    const fonts = document.fonts
    const bump = () => setFontsVersion((v) => v + 1)
    void fonts.ready.then(bump)
    fonts.addEventListener('loadingdone', bump)
    return () => fonts.removeEventListener('loadingdone', bump)
  }, [])

  // Reflow after every render: the text, a block's size or its style may have changed.
  // Splitting is cached per chain, so this is cheap when nothing relevant changed.
  useLayoutEffect(() => {
    const next: Chunks = {}
    for (const chain of chains) {
      const head = findLeafInPages(pages, chain.headId)
      const frames = chain.frameIds.map(measureFrame).filter((frame): frame is FrameBox => frame !== null)
      if (!head || frames.length !== chain.frameIds.length) continue
      const key = `${fontsVersion}|${frames.map(frameKey).join('|')}|${head.content}`
      let layout = layoutCache.current.get(chain.headId)
      if (!layout || layout.key !== key) {
        layout = { key, chunks: splitFlow(head.content, frames) }
        layoutCache.current.set(chain.headId, layout)
      }
      const parts = layout.chunks
      chain.frameIds.forEach((id, index) => {
        next[id] = parts[index] ?? ''
      })
    }
    if (sameChunks(chunksRef.current, next)) return
    pendingCaret.current = captureCaret(chains, chunksRef.current, next, editors.current)
    commitChunks(next)
  })

  // After the editors have shown their new parts (child effects run first), put the caret back
  // at the same place in the text, possibly in another block.
  useEffect(() => {
    const caret = pendingCaret.current
    if (!caret || caret.chunks !== chunks) return
    pendingCaret.current = null
    const chain = chains.find((c) => c.headId === caret.headId)
    if (chain) restoreCaret(chain, caret.offset, editors.current)
  })

  const onChunkChange = useCallback(
    (blockId: string, html: string) => {
      const chain = latest.current.chains.find((c) => c.frameIds.includes(blockId))
      if (!chain) {
        actions.updateContent(blockId, html)
        return
      }
      const next = { ...chunksRef.current, [blockId]: html }
      const full = joinChunks(chain.frameIds.map((id) => next[id] ?? ''))
      // Update the part right away (not after the next reflow) so the editor's own echo is
      // recognised and never re-applied over newer keystrokes.
      commitChunks(next)
      actions.updateContent(chain.headId, full)
    },
    [actions, commitChunks],
  )

  const registerEditor = useCallback((blockId: string, editor: Editor) => {
    editors.current.set(blockId, editor)
    return () => {
      if (editors.current.get(blockId) === editor) editors.current.delete(blockId)
    }
  }, [])

  const continueOnNextPage = useCallback(
    (blockId: string) => {
      const { pages, chains, notify } = latest.current
      const pageIndex = pages.findIndex((page) => findLeaf(page.root, blockId))
      if (pageIndex < 0) return
      const nextPage = pages[pageIndex + 1]
      if (nextPage) {
        // Only an empty, unlinked block in the same place on the next page: existing text is never moved.
        const linked = new Set(chains.flatMap((chain) => chain.frameIds))
        const candidates = allLeaves([nextPage])
          .filter((leaf) => !leaf.flowTo && !linked.has(leaf.id) && leaf.content === '')
          .map((leaf) => leaf.id)
        const target = blockInSamePlace(blockId, candidates)
        if (target) {
          actions.linkFlow(blockId, target)
          return
        }
      }
      // Otherwise insert a page with the same layout right after this one.
      if (pages.length >= MAX_PAGES) {
        notify(`A CV can have at most ${MAX_PAGES} pages.`)
        return
      }
      const page = pages[pageIndex]
      const root = cloneLayout(page.root)
      const path = pathTo(page.root, blockId)
      const target = path && nodeAtPath(root, path)
      if (target) actions.linkFlow(blockId, target.id, { index: pageIndex + 1, root })
    },
    [actions],
  )

  const value = useMemo<FlowContextValue>(() => {
    const frames = new Map<string, { chain: FlowChain; index: number }>()
    for (const chain of chains) chain.frameIds.forEach((id, index) => frames.set(id, { chain, index }))
    const pageNumberOf = (id: string) => pages.findIndex((page) => findLeaf(page.root, id)) + 1 || null

    return {
      chunkFor: (blockId) => (frames.has(blockId) ? chunks[blockId] : undefined),
      onChunkChange,
      registerEditor,
      linkOf: (blockId) => {
        const frame = frames.get(blockId)
        if (!frame) return null
        const { frameIds } = frame.chain
        return {
          fromPage: frame.index > 0 ? pageNumberOf(frameIds[frame.index - 1]) : null,
          toPage: frame.index < frameIds.length - 1 ? pageNumberOf(frameIds[frame.index + 1]) : null,
        }
      },
      continueOnNextPage,
      stopContinuing: (blockId) => actions.unlinkFlow(blockId),
    }
  }, [chains, chunks, pages, onChunkChange, registerEditor, continueOnNextPage, actions])

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>
}

/** If a block of a chain that is about to change has the caret, remember where it is in the whole text. */
function captureCaret(chains: FlowChain[], before: Chunks, after: Chunks, editors: Map<string, Editor>): PendingCaret | null {
  for (const chain of chains) {
    if (chain.frameIds.every((id) => before[id] === after[id])) continue
    const focused = chain.frameIds.findIndex((id) => editors.get(id)?.isFocused)
    if (focused < 0) continue
    let offset = 0
    for (const id of chain.frameIds.slice(0, focused)) {
      const editor = editors.get(id)
      if (!editor) return null
      if (!editor.isEmpty) offset += textLength(editor.state.doc) + 1
    }
    const editor = editors.get(chain.frameIds[focused])
    if (!editor) return null
    offset += textOffsetAt(editor.state.doc, editor.state.selection.head)
    return { headId: chain.headId, offset, chunks: after }
  }
  return null
}

function restoreCaret(chain: FlowChain, offset: number, editors: Map<string, Editor>) {
  let remaining = offset
  chain.frameIds.forEach((id, index) => {
    if (remaining < 0) return
    const editor = editors.get(id)
    if (!editor || editor.isDestroyed) return
    const last = index === chain.frameIds.length - 1
    const length = textLength(editor.state.doc)
    if (remaining <= length || last) {
      editor.commands.focus(posAtTextOffset(editor.state.doc, Math.min(remaining, length)))
      remaining = -1
    } else if (!editor.isEmpty) {
      remaining -= length + 1
    }
  })
}
