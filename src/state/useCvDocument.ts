import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import type { BlockStyle, CvDocument, LayoutNode, SplitDirection } from '../types'
import { STORAGE_KEY } from '../lib/constants'
import { createId, isLayoutNode } from '../lib/tree'
import { createSidebarTemplate } from '../lib/templates'
import { createHistory, historyReducer, type EditAction } from './history'

export type SaveStatus = 'saved' | 'saving' | 'unavailable'

interface InitResult {
  root: LayoutNode
  restoreFailed: boolean
}

function loadInitial(): InitResult {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { root: createSidebarTemplate(), restoreFailed: false }
    const parsed: unknown = JSON.parse(raw)
    const root = parseDocument(parsed)
    if (root) return { root, restoreFailed: false }
    return { root: createSidebarTemplate(), restoreFailed: true }
  } catch {
    return { root: createSidebarTemplate(), restoreFailed: false }
  }
}

/** Accepts a full CvDocument or a bare LayoutNode. Returns null if invalid. */
export function parseDocument(value: unknown): LayoutNode | null {
  if (typeof value === 'object' && value !== null && 'root' in value) {
    const root = (value as { root: unknown }).root
    return isLayoutNode(root) ? root : null
  }
  return isLayoutNode(value) ? value : null
}

export function serializeDocument(root: LayoutNode): string {
  const doc: CvDocument = { version: 1, root }
  return JSON.stringify(doc, null, 2)
}

export function useCvDocument() {
  const [init] = useState(loadInitial)
  const [state, dispatch] = useReducer(historyReducer, init.root, createHistory)
  const [savedRoot, setSavedRoot] = useState<LayoutNode | null>(null)
  const [storageFailed, setStorageFailed] = useState(false)

  // Debounced autosave.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeDocument(state.present))
        setStorageFailed(false)
      } catch {
        setStorageFailed(true)
      }
      setSavedRoot(state.present)
    }, 400)
    return () => window.clearTimeout(handle)
  }, [state.present])

  const saveStatus: SaveStatus = storageFailed
    ? 'unavailable'
    : savedRoot === state.present || savedRoot === null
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
      replace: (root: LayoutNode) => edit({ type: 'replace', root }),
      undo: () => dispatch({ type: 'undo' }),
      redo: () => dispatch({ type: 'redo' }),
    }),
    [edit],
  )

  return {
    root: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    saveStatus,
    restoreFailed: init.restoreFailed,
    actions,
  }
}

export type DocumentActions = ReturnType<typeof useCvDocument>['actions']
