/**
 * Text flow: a chain of blocks linked with `flowTo` shows one text. The first block (the head)
 * stores all of it; when rendering, each block in the chain shows the part that fits (see
 * flowLayout.ts). These helpers are pure.
 */
import type { CvPage, LayoutNode, LeafNode } from '../types'
import type { Node as PMNode } from '@tiptap/pm/model'
import { isList, parseHtml, serializeNodes, topLevelNodes } from './editorSchema'
import { findLeafInPages, mapPages } from './pages'
import { patchLeaf } from './tree'

export interface FlowChain {
  headId: string
  /** Block ids in flow order, head first. Always at least two. */
  frameIds: string[]
}

function collectLeaves(node: LayoutNode, out: LeafNode[]) {
  if (node.kind === 'leaf') out.push(node)
  else {
    collectLeaves(node.children[0], out)
    collectLeaves(node.children[1], out)
  }
}

export function allLeaves(pages: CvPage[]): LeafNode[] {
  const out: LeafNode[] = []
  for (const page of pages) collectLeaves(page.root, out)
  return out
}

/**
 * Chains of linked blocks. A link to a missing block (e.g. deleted) ends the chain there; a block
 * can only be in one chain, which also cuts cycles.
 */
export function getFlowChains(pages: CvPage[]): FlowChain[] {
  const leaves = allLeaves(pages)
  const byId = new Map(leaves.map((leaf) => [leaf.id, leaf]))
  const linkedTo = new Set<string>()
  for (const leaf of leaves) if (leaf.flowTo && leaf.flowTo !== leaf.id && byId.has(leaf.flowTo)) linkedTo.add(leaf.flowTo)

  const used = new Set<string>()
  const chains: FlowChain[] = []
  for (const leaf of leaves) {
    if (!leaf.flowTo || linkedTo.has(leaf.id) || used.has(leaf.id)) continue
    const frameIds = [leaf.id]
    used.add(leaf.id)
    let next = byId.get(leaf.flowTo)
    while (next && !used.has(next.id)) {
      frameIds.push(next.id)
      used.add(next.id)
      next = next.flowTo ? byId.get(next.flowTo) : undefined
    }
    if (frameIds.length > 1) chains.push({ headId: leaf.id, frameIds })
  }
  return chains
}

/**
 * Makes text that doesn't fit in `fromId` continue in `toId`. Any text already in `toId` is
 * appended to the flow, so nothing is lost. `fromId` must be a normal block or the last block of
 * a chain; `toId` must not be in a chain.
 */
export function linkFlow(pages: CvPage[], fromId: string, toId: string): CvPage[] {
  if (fromId === toId) return pages
  const chains = getFlowChains(pages)
  const chainOf = (id: string) => chains.find((chain) => chain.frameIds.includes(id))
  const from = findLeafInPages(pages, fromId)
  const target = findLeafInPages(pages, toId)
  if (!from || !target || chainOf(toId)) return pages
  const fromChain = chainOf(fromId)
  if (fromChain && fromChain.frameIds[fromChain.frameIds.length - 1] !== fromId) return pages

  const headId = fromChain?.headId ?? fromId
  const head = findLeafInPages(pages, headId)
  if (!head) return pages
  const content = head.content + target.content
  return mapPages(pages, (root) => {
    let next = patchLeaf(root, fromId, { flowTo: toId })
    next = patchLeaf(next, headId, { content })
    return patchLeaf(next, toId, { content: '' })
  })
}

/** Stops the flow after `id`; the text that was shown in the following blocks goes back to the earlier ones. */
export function unlinkFlow(pages: CvPage[], id: string): CvPage[] {
  return mapPages(pages, (root) => patchLeaf(root, id, { flowTo: undefined }))
}

/**
 * Joins the parts shown in a chain's blocks back into one text. A list split between two blocks
 * becomes one list again.
 */
export function joinChunks(parts: string[]): string {
  const nodes: PMNode[] = []
  for (const html of parts) {
    if (!html) continue
    const next = topLevelNodes(parseHtml(html))
    const last = nodes[nodes.length - 1]
    const first = next[0]
    if (last && first && isList(last) && last.type === first.type) {
      nodes[nodes.length - 1] = last.copy(last.content.append(first.content))
      next.shift()
    }
    nodes.push(...next)
  }
  return serializeNodes(nodes)
}

// ---------- Caret positions as text offsets ----------
// Blocks are counted like `doc.textBetween(…, '\n', '\n')`, so an offset means the same place
// whether the text is in one block or split over several (with one separator between parts).

export const textLength = (doc: PMNode) => doc.textBetween(0, doc.content.size, '\n', '\n').length

export const textOffsetAt = (doc: PMNode, pos: number) => doc.textBetween(0, pos, '\n', '\n').length

/** Inverse of `textOffsetAt`. */
export function posAtTextOffset(doc: PMNode, offset: number): number {
  let count = 0
  let first = true
  let found = -1
  doc.descendants((node, pos) => {
    if (found >= 0) return false
    const leafText = node.isLeaf && !node.isText
    if (node.isBlock && (leafText || node.isTextblock)) {
      if (first) first = false
      else count += 1
    }
    if (node.isText) {
      const length = node.text?.length ?? 0
      if (count + length >= offset) found = pos + (offset - count)
      else count += length
      return false
    }
    if (node.isTextblock && count >= offset) {
      found = pos + 1
      return false
    }
    if (leafText) {
      count += 1
      if (count >= offset) found = pos + node.nodeSize
      return false
    }
    return true
  })
  return found >= 0 ? found : doc.content.size
}
