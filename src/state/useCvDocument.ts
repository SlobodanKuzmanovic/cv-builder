import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import type { BlockStyle, CvDocument, CvPage, LayoutNode, SplitDirection } from '../types'
import { BACKUP_STORAGE_KEY, LEGACY_STORAGE_KEY, STORAGE_KEY } from '../lib/constants'
import { createId, isLayoutNode, isRecord } from '../lib/tree'
import { createPage, isPageList } from '../lib/pages'
import { createSidebarTemplate } from '../lib/templates'
import { createHistory, historyReducer, type EditAction } from './history'

export type SaveStatus = 'saved' | 'saving' | 'unavailable'

interface InitResult {
  pages: CvPage[]
  title: string
  restoreFailed: boolean
}

export const MAX_TITLE_LENGTH = 120

const templatePages = (): CvPage[] => [createPage(createSidebarTemplate())]

function loadInitial(): InitResult {
  let raw: string | null
  try {
    // Older single-page documents are only read; the legacy key is left untouched as a fallback copy.
    raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
  } catch {
    return { pages: templatePages(), title: '', restoreFailed: false } // storage unavailable
  }
  if (!raw) return { pages: templatePages(), title: '', restoreFailed: false }

  try {
    const value: unknown = JSON.parse(raw)
    const pages = parseDocument(value)
    if (pages) return { pages, title: parseTitle(value), restoreFailed: false }
  } catch {
    // Corrupt JSON: handled below like invalid data.
  }
  // Autosave will soon write the template over the main key, so keep the unreadable data.
  try {
    localStorage.setItem(BACKUP_STORAGE_KEY, raw)
  } catch {
    // Nothing more we can do.
  }
  return { pages: templatePages(), title: '', restoreFailed: true }
}

/**
 * Accepts a multi-page document ({ pages }), a single-page v1 document ({ root }) or a bare
 * LayoutNode. Returns null if invalid.
 */
export function parseDocument(value: unknown): CvPage[] | null {
  if (isRecord(value) && 'pages' in value) return isPageList(value.pages) ? value.pages : null
  if (isRecord(value) && 'root' in value) return isLayoutNode(value.root) ? [createPage(value.root)] : null
  return isLayoutNode(value) ? [createPage(value)] : null
}

/** The document name from a parsed file, or '' when it has none (older files, bare nodes). */
export function parseTitle(value: unknown): string {
  if (!isRecord(value) || typeof value.title !== 'string') return ''
  return value.title.slice(0, MAX_TITLE_LENGTH)
}

export function serializeDocument(pages: CvPage[], title: string): string {
  const doc: CvDocument = { version: 2, pages, ...(title ? { title } : {}) }
  return JSON.stringify(doc, null, 2)
}

export function useCvDocument() {
  const [init] = useState(loadInitial)
  const [state, dispatch] = useReducer(historyReducer, init.pages, createHistory)
  // Kept outside the undo history: renaming is not an edit of the CV itself.
  const [title, setTitle] = useState(init.title)
  const [savedPages, setSavedPages] = useState<CvPage[] | null>(null)
  const [storageFailed, setStorageFailed] = useState(false)

  // Debounced autosave.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeDocument(state.present, title))
        setStorageFailed(false)
      } catch {
        setStorageFailed(true)
      }
      setSavedPages(state.present)
    }, 400)
    return () => window.clearTimeout(handle)
  }, [state.present, title])

  const saveStatus: SaveStatus = storageFailed
    ? 'unavailable'
    : savedPages === state.present || savedPages === null
      ? 'saved'
      : 'saving'

  const edit = useCallback((action: EditAction) => dispatch({ ...action, at: Date.now() }), [])

  const actions = useMemo(
    () => ({
      /** Returns the id of the newly created block. */
      split(id: string, direction: SplitDirection): string {
        const newLeafId = createId()
        edit({ type: 'split', id, direction, newLeafId, splitId: createId() })
        return newLeafId
      },
      remove: (id: string) => edit({ type: 'remove', id }),
      swap: (id: string) => edit({ type: 'swap', id }),
      setRatio: (id: string, ratio: number) => edit({ type: 'setRatio', id, ratio }),
      updateStyle: (id: string, patch: Partial<BlockStyle>) => edit({ type: 'updateStyle', id, patch }),
      updateContent: (id: string, html: string) => edit({ type: 'updateContent', id, html }),
      addPage: (index: number, root: LayoutNode) => edit({ type: 'addPage', index, page: createPage(root) }),
      removePage: (pageId: string) => edit({ type: 'removePage', pageId }),
      movePage: (pageId: string, delta: -1 | 1) => edit({ type: 'movePage', pageId, delta }),
      /** Text that doesn't fit in `fromId` continues in `toId`, optionally on a newly inserted page. */
      linkFlow: (fromId: string, toId: string, newPage?: { index: number; root: LayoutNode }) =>
        edit({
          type: 'linkFlow',
          fromId,
          toId,
          newPage: newPage && { index: newPage.index, page: createPage(newPage.root) },
        }),
      unlinkFlow: (id: string) => edit({ type: 'unlinkFlow', id }),
      replace: (pages: CvPage[]) => edit({ type: 'replace', pages }),
      undo: () => dispatch({ type: 'undo' }),
      redo: () => dispatch({ type: 'redo' }),
    }),
    [edit],
  )

  return {
    pages: state.present,
    title,
    setTitle,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    saveStatus,
    restoreFailed: init.restoreFailed,
    actions,
  }
}

export type DocumentActions = ReturnType<typeof useCvDocument>['actions']
