import { useEffect, useLayoutEffect, useRef } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import { EXTENSIONS } from '../lib/editorSchema'
import { useEditorContext } from '../state/EditorContext'
import { useFlow } from '../state/FlowContext'

interface BlockEditorProps {
  blockId: string
  html: string
  /** Set when the block shows part of a text flow; otherwise edits go straight to the block. */
  onChange?: (html: string) => void
}

export function BlockEditor({ blockId, html, onChange }: BlockEditorProps) {
  const { actions, select, setActiveEditor, releaseEditor, focusRequest } = useEditorContext()
  const { registerEditor } = useFlow()

  // Keep callbacks in refs: useEditor's options are captured once.
  const latest = useRef({ actions, select, setActiveEditor, blockId, onChange })
  /** Last HTML this editor reported; used to tell our own echoes from external changes. */
  const lastEmitted = useRef(html)
  useLayoutEffect(() => {
    latest.current = { actions, select, setActiveEditor, blockId, onChange }
  })

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: html,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'block-prose', spellcheck: 'true' } },
    onUpdate: ({ editor }) => {
      const { actions, blockId, onChange } = latest.current
      const next = editor.isEmpty ? '' : editor.getHTML()
      lastEmitted.current = next
      if (onChange) onChange(next)
      else actions.updateContent(blockId, next)
    },
    onFocus: ({ editor }) => {
      latest.current.select(latest.current.blockId)
      latest.current.setActiveEditor(editor)
    },
  })

  // Sync external changes (undo/redo, import, template) into the editor.
  // Our own updates echo back through props slightly later — while the user may
  // already have typed more — so those echoes must be ignored, not re-applied.
  useEffect(() => {
    if (!editor || editor.isDestroyed || html === lastEmitted.current) return
    lastEmitted.current = html
    const current = editor.isEmpty ? '' : editor.getHTML()
    if (current !== html) editor.commands.setContent(html, { emitUpdate: false })
  }, [editor, html])

  // Programmatic focus (e.g. right after a split, or clicking the block padding).
  useEffect(() => {
    if (!editor || editor.isDestroyed || focusRequest?.id !== blockId) return
    editor.commands.focus('end')
  }, [editor, focusRequest, blockId])

  useEffect(() => {
    if (!editor) return
    return () => releaseEditor(editor as Editor)
  }, [editor, releaseEditor])

  // Text flow needs the editors to move the caret between blocks when text reflows.
  useEffect(() => {
    if (!editor) return
    return registerEditor(blockId, editor)
  }, [editor, blockId, registerEditor])

  return <EditorContent editor={editor} className="block-editor" />
}
