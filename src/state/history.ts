import type { BlockStyle, LayoutNode, SplitDirection } from '../types'
import {
  removeNode,
  setRatio,
  splitLeaf,
  swapWithSibling,
  updateLeafContent,
  updateLeafStyle,
} from '../lib/tree'

export type EditAction =
  | { type: 'split'; id: string; direction: SplitDirection; newLeafId: string; splitId: string }
  | { type: 'remove'; id: string }
  | { type: 'swap'; id: string }
  | { type: 'setRatio'; id: string; ratio: number }
  | { type: 'updateStyle'; id: string; patch: Partial<BlockStyle> }
  | { type: 'updateContent'; id: string; html: string }
  | { type: 'replace'; root: LayoutNode }

export type HistoryAction = (EditAction & { at: number }) | { type: 'undo' } | { type: 'redo' }

export interface HistoryState {
  past: LayoutNode[]
  present: LayoutNode
  future: LayoutNode[]
  /** Consecutive edits with the same key inside the window merge into one undo step. */
  coalesceKey: string | null
  lastAt: number
}

const HISTORY_LIMIT = 100
const COALESCE_WINDOW_MS = 1200

function applyEdit(root: LayoutNode, action: EditAction): LayoutNode {
  switch (action.type) {
    case 'split':
      return splitLeaf(root, action.id, action.direction, action.newLeafId, action.splitId)
    case 'remove':
      return removeNode(root, action.id)
    case 'swap':
      return swapWithSibling(root, action.id)
    case 'setRatio':
      return setRatio(root, action.id, action.ratio)
    case 'updateStyle':
      return updateLeafStyle(root, action.id, action.patch)
    case 'updateContent':
      return updateLeafContent(root, action.id, action.html)
    case 'replace':
      return action.root
  }
}

function coalesceKeyFor(action: EditAction): string | null {
  if (action.type === 'updateContent') return `content:${action.id}`
  if (action.type === 'updateStyle') return `style:${action.id}:${Object.keys(action.patch).sort().join(',')}`
  return null
}

export function createHistory(present: LayoutNode): HistoryState {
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
