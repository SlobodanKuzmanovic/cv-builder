import { useEffect, useLayoutEffect, useRef } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import { Placeholder } from '@tiptap/extensions'
import { useEditorContext } from '../state/EditorContext'

interface BlockEditorProps {
  blockId: string
  html: string
}

/** Extensions are created once and shared by every block editor. */
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // Undo/redo is handled by the document history so layout + text share one timeline.
    undoRedo: false,
    link: { openOnClick: false, autolink: true },
    code: false,
    codeBlock: false,
    blockquote: false,
  }),
  TextStyle,
  Color,
  FontSize,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Placeholder.configure({ placeholder: 'Type here…' }),
]

export function BlockEditor({ blockId, html }: BlockEditorProps) {
  const { actions, select, setActiveEditor, releaseEditor, focusRequest } = useEditorContext()

  // Keep callbacks in refs: useEditor's options are captured once.
  const latest = useRef({ actions, select, setActiveEditor, blockId })
  /** Last HTML this editor reported; used to tell our own echoes from external changes. */
  const lastEmitted = useRef(html)
  useLayoutEffect(() => {
    latest.current = { actions, select, setActiveEditor, blockId }
  })

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: html,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'block-prose', spellcheck: 'true' } },
    onUpdate: ({ editor }) => {
      const { actions, blockId } = latest.current
      const next = editor.isEmpty ? '' : editor.getHTML()
      lastEmitted.current = next
      actions.updateContent(blockId, next)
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

  return <EditorContent editor={editor} className="block-editor" />
}
