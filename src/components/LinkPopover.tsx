import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { Editor } from '@tiptap/react'
import { normalizeUrl } from '../lib/links'

interface LinkPopoverProps {
  editor: Editor
  /** The toolbar's link button; the popover opens below it. */
  anchor: DOMRect
  /** `refocus`: put the caret back in the text (after applying, or on Escape). */
  onClose: (refocus: boolean) => void
}

const WIDTH = 320

export function LinkPopover({ editor, anchor, onClose }: LinkPopoverProps) {
  const attrs: { href?: unknown } = editor.getAttributes('link')
  const existing = typeof attrs.href === 'string' ? attrs.href : ''
  // Nothing selected and not inside a link: we insert new linked text, so ask what it should say.
  const [needsText] = useState(() => !existing && editor.state.selection.empty)
  const [url, setUrl] = useState(existing)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const rootRef = useRef<HTMLFormElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    urlRef.current?.focus()
    urlRef.current?.select()
  }, [])

  // Clicking anywhere else closes it (the toolbar's link button toggles it itself).
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target) && !(e.target instanceof Element && e.target.closest('.tool--link'))) {
        onClose(false)
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [onClose])

  const apply = (e: FormEvent) => {
    e.preventDefault()
    const href = normalizeUrl(url)
    if (!href) {
      setError('Enter a web address, an email address or a phone number.')
      return
    }
    if (needsText) {
      const label = text.trim() || url.trim()
      editor.chain().focus().insertContent({ type: 'text', text: label, marks: [{ type: 'link', attrs: { href } }] }).run()
    } else {
      // Inside an existing link with nothing selected, change the whole link.
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    }
    onClose(false)
  }

  const remove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    onClose(false)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose(true)
    }
  }

  const left = Math.max(8, Math.min(anchor.left, window.innerWidth - WIDTH - 8))
  const preview = normalizeUrl(url)

  return (
    <form
      ref={rootRef}
      className="link-popover"
      style={{ top: anchor.bottom + 6, left, width: WIDTH }}
      onSubmit={apply}
      onKeyDown={onKeyDown}
      aria-label={existing ? 'Edit link' : 'Add link'}
    >
      <label className="field">
        <span className="field__label">Link to</span>
        <input
          ref={urlRef}
          className="input"
          value={url}
          placeholder="linkedin.com/in/you, name@email.com, +381…"
          spellCheck={false}
          onChange={(e) => {
            setUrl(e.target.value)
            setError(null)
          }}
        />
      </label>
      {needsText && (
        <label className="field">
          <span className="field__label">Text to show</span>
          <input
            className="input"
            value={text}
            placeholder="Same as the link"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      )}
      {error && <p className="link-popover__error" role="alert">{error}</p>}

      <div className="link-popover__actions">
        {preview && (
          <a className="link-popover__open" href={preview} target="_blank" rel="noopener noreferrer" title="Check the link in a new tab">
            Open
          </a>
        )}
        {existing && (
          <button type="button" className="btn btn--danger" onClick={remove}>
            Remove
          </button>
        )}
        <button type="button" className="btn" onClick={() => onClose(true)}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary">
          {existing ? 'Save' : 'Add link'}
        </button>
      </div>
    </form>
  )
}
