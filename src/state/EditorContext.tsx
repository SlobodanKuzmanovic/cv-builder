import { createContext, useContext } from 'react'
import type { Editor } from '@tiptap/react'
import type { DocumentActions } from './useCvDocument'

export interface FocusRequest {
  id: string
  /** Changes on every request so the same block can be re-focused. */
  nonce: number
}

export interface EditorContextValue {
  selectedId: string | null
  select: (id: string | null) => void
  actions: DocumentActions
  focusRequest: FocusRequest | null
  requestFocus: (id: string) => void
  /** Called by block editors when they gain focus / unmount. */
  setActiveEditor: (editor: Editor | null) => void
  releaseEditor: (editor: Editor) => void
  /** Splits a block, then selects and focuses the new one. */
  splitBlock: (id: string, direction: 'row' | 'column') => void
  removeBlock: (id: string) => void
  /** True when the block is the only one on its page, so it can't be swapped or deleted. */
  isPageRoot: (id: string) => boolean
}

export const EditorContext = createContext<EditorContextValue | null>(null)

export function useEditorContext(): EditorContextValue {
  const ctx = useContext(EditorContext)
  if (!ctx) throw new Error('useEditorContext must be used inside <EditorContext.Provider>')
  return ctx
}
