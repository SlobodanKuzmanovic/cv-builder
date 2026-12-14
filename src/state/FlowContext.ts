import { createContext, useContext } from 'react'
import type { Editor } from '@tiptap/react'

export interface FlowLink {
  /** 1-based page numbers, or null at either end of the chain. */
  fromPage: number | null
  toPage: number | null
}

export interface FlowContextValue {
  /** The part of a flowing text shown in this block, or undefined if the block isn't in a flow (yet). */
  chunkFor: (blockId: string) => string | undefined
  /** A block in a flow was edited: rebuild the whole text and store it in the chain's first block. */
  onChunkChange: (blockId: string, html: string) => void
  /** Returns the unregister function. */
  registerEditor: (blockId: string, editor: Editor) => () => void
  /** Where this block's text comes from / continues, or null if it isn't linked. */
  linkOf: (blockId: string) => FlowLink | null
  /** Continue this block's overflowing text in the matching block on the next page (added if needed). */
  continueOnNextPage: (blockId: string) => void
  /** Stop the text continuing after this block. */
  stopContinuing: (blockId: string) => void
}

export const FlowContext = createContext<FlowContextValue | null>(null)

export function useFlow(): FlowContextValue {
  const ctx = useContext(FlowContext)
  if (!ctx) throw new Error('useFlow must be used inside <FlowProvider>')
  return ctx
}
