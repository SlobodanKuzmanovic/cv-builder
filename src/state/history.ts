import type { BlockStyle, CvPage, SplitDirection } from '../types'
import {
  removeNode,
  setRatio,
  splitLeaf,
  swapWithSibling,
  updateLeafContent,
  updateLeafStyle,
} from '../lib/tree'
import { insertPage, mapPages, movePage, removePage } from '../lib/pages'
import { linkFlow, unlinkFlow } from '../lib/flow'

export type EditAction =
  | { type: 'split'; id: string; direction: SplitDirection; newLeafId: string; splitId: string }
  | { type: 'remove'; id: string }
  | { type: 'swap'; id: string }
  | { type: 'setRatio'; id: string; ratio: number }
  | { type: 'updateStyle'; id: string; patch: Partial<BlockStyle> }
  | { type: 'updateContent'; id: string; html: string }
  | { type: 'addPage'; index: number; page: CvPage }
  | { type: 'removePage'; pageId: string }
  | { type: 'movePage'; pageId: string; delta: -1 | 1 }
  /** `newPage` is inserted first, so "add a page and continue the text there" is one undo step. */
  | { type: 'linkFlow'; fromId: string; toId: string; newPage?: { index: number; page: CvPage } }
  | { type: 'unlinkFlow'; id: string }
  | { type: 'replace'; pages: CvPage[] }

export type HistoryAction = (EditAction & { at: number }) | { type: 'undo' } | { type: 'redo' }

export interface HistoryState {
  past: CvPage[][]
  present: CvPage[]
  future: CvPage[][]
  /** Consecutive edits with the same key inside the window merge into one undo step. */
  coalesceKey: string | null
  lastAt: number
}

const HISTORY_LIMIT = 100
const COALESCE_WINDOW_MS = 1200

function applyEdit(pages: CvPage[], action: EditAction): CvPage[] {
  // Node ids are unique across pages, so tree edits can simply run on every page.
  switch (action.type) {
    case 'split':
      return mapPages(pages, (root) => splitLeaf(root, action.id, action.direction, action.newLeafId, action.splitId))
    case 'remove':
      return mapPages(pages, (root) => removeNode(root, action.id))
    case 'swap':
      return mapPages(pages, (root) => swapWithSibling(root, action.id))
    case 'setRatio':
      return mapPages(pages, (root) => setRatio(root, action.id, action.ratio))
    case 'updateStyle':
      return mapPages(pages, (root) => updateLeafStyle(root, action.id, action.patch))
    case 'updateContent':
      return mapPages(pages, (root) => updateLeafContent(root, action.id, action.html))
    case 'addPage':
      return insertPage(pages, action.index, action.page)
    case 'removePage':
      return removePage(pages, action.pageId)
    case 'movePage':
      return movePage(pages, action.pageId, action.delta)
    case 'linkFlow': {
      const withPage = action.newPage ? insertPage(pages, action.newPage.index, action.newPage.page) : pages
      return linkFlow(withPage, action.fromId, action.toId)
    }
    case 'unlinkFlow':
      return unlinkFlow(pages, action.id)
    case 'replace':
      return action.pages
  }
}

function coalesceKeyFor(action: EditAction): string | null {
  if (action.type === 'updateContent') return `content:${action.id}`
  if (action.type === 'updateStyle') return `style:${action.id}:${Object.keys(action.patch).sort().join(',')}`
  return null
}

export function createHistory(present: CvPage[]): HistoryState {
  return { past: [], present, future: [], coalesceKey: null, lastAt: 0 }
}

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  if (action.type === 'undo') {
    const previous = state.past[state.past.length - 1]
    if (!previous) return state
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future],
      coalesceKey: null,
      lastAt: 0,
    }
  }
  if (action.type === 'redo') {
    const [next, ...rest] = state.future
    if (!next) return state
    return { past: [...state.past, state.present], present: next, future: rest, coalesceKey: null, lastAt: 0 }
  }

  const present = applyEdit(state.present, action)
  if (present === state.present) return state

  const key = coalesceKeyFor(action)
  const merge = key !== null && key === state.coalesceKey && action.at - state.lastAt < COALESCE_WINDOW_MS

  return {
    past: merge ? state.past : [...state.past, state.present].slice(-HISTORY_LIMIT),
    present,
    future: [],
    coalesceKey: key,
    lastAt: action.at,
  }
}
