import { useEditorState, type Editor } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { FONT_SIZES_PT } from '../lib/constants'
import { Icon, type IconName } from './Icon'
import { LinkPopover } from './LinkPopover'

type TextBlockType = 'paragraph' | 'h1' | 'h2' | 'h3'

/** Dropdown value that removes the text's own size, so it follows the block's size again. */
const RESET_SIZE = 'reset'

const roundPt = (pt: number) => Math.round(pt * 2) / 2

/** "12pt" → 12, "16px" → 12; null for other units. */
function parsePt(size: string): number | null {
  const match = /^([\d.]+)(pt|px)$/.exec(size.trim())
  if (!match) return null
  const value = parseFloat(match[1])
  return roundPt(match[2] === 'px' ? value * 0.75 : value)
}

/**
 * The size the text at the caret actually has, in pt: its own size if it was given one, otherwise
 * what it inherits (the block's base size, scaled for headings), read from the rendered text.
 */
function sizeAtCaret(editor: Editor, ownSize: string | undefined): number | null {
  const own = ownSize ? parsePt(ownSize) : null
  if (own !== null) return own
  // This runs while the toolbar renders, so it must never throw: an error here blanks the whole
  // app. domAtPos works for any selection, including Ctrl+A (whose start is outside every
  // paragraph, where `$from.before()` throws).
  try {
    const { node } = editor.view.domAtPos(editor.state.selection.from)
    const element = node instanceof Element ? node : node.parentElement
    if (!element) return null
    return roundPt(parseFloat(getComputedStyle(element).fontSize) * 0.75) // CSS px → pt
  } catch {
    return null
  }
}

function ToolButton({
  icon,
  label,
  active,
  disabled,
  className,
  ref,
  onClick,
}: {
  icon: IconName
  label: string
  active?: boolean
  disabled?: boolean
  className?: string
  ref?: Ref<HTMLButtonElement>
  onClick: () => void
}) {
  return (
    <button
      ref={ref}
      type="button"
      className={`tool${className ? ` ${className}` : ''}${active ? ' is-active' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keep the editor's selection when clicking toolbar buttons.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  )
}

const Sep = () => <span className="toolbar__sep" aria-hidden="true" />
const Group = ({ children }: { children: ReactNode }) => <div className="toolbar__group">{children}</div>

export function FormatToolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor || editor.isDestroyed) return null
      const blockType: TextBlockType = editor.isActive('heading', { level: 1 })
        ? 'h1'
        : editor.isActive('heading', { level: 2 })
          ? 'h2'
          : editor.isActive('heading', { level: 3 })
            ? 'h3'
            : 'paragraph'
      const attrs = editor.getAttributes('textStyle') as { color?: string; fontSize?: string }
      return {
        blockType,
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        underline: editor.isActive('underline'),
        strike: editor.isActive('strike'),
        bulletList: editor.isActive('bulletList'),
        orderedList: editor.isActive('orderedList'),
        link: editor.isActive('link'),
        alignLeft: editor.isActive({ textAlign: 'left' }) || !['center', 'right'].some((a) => editor.isActive({ textAlign: a })),
        alignCenter: editor.isActive({ textAlign: 'center' }),
        alignRight: editor.isActive({ textAlign: 'right' }),
        color: attrs.color ?? '',
        /** Size shown in the dropdown, in pt (null if unknown). */
        fontSizePt: sizeAtCaret(editor, attrs.fontSize),
        /** True when the text has its own size (not just the block's). */
        hasOwnSize: Boolean(attrs.fontSize),
      }
    },
  })

  const disabled = !state || !editor
  const chain = () => editor!.chain().focus()

  // The standard sizes, plus the current one if it isn't among them (e.g. 13.5 pt for a heading).
  const currentPt = state?.fontSizePt ?? null
  const sizeOptions =
    currentPt !== null && !FONT_SIZES_PT.includes(currentPt)
      ? [...FONT_SIZES_PT, currentPt].sort((a, b) => a - b)
      : FONT_SIZES_PT

  const linkButtonRef = useRef<HTMLButtonElement>(null)
  /** The open link form: where it opens and for which editor (null while closed). */
  const [linkForm, setLinkForm] = useState<{ editor: Editor; anchor: DOMRect } | null>(null)
  // If another block (or none) is now being edited, the form belonged to the old one.
  const linkAnchor = editor && linkForm?.editor === editor ? linkForm.anchor : null
  const openLink = useCallback(() => {
    const anchor = linkButtonRef.current?.getBoundingClientRect()
    if (editor && anchor) setLinkForm({ editor, anchor })
  }, [editor])
  const closeLink = useCallback(
    (refocus: boolean) => {
      setLinkForm(null)
      if (refocus && editor && !editor.isDestroyed) editor.commands.focus()
    },
    [editor],
  )

  // Ctrl/Cmd+K while typing opens the link form (and stops the browser's own shortcut).
  useEffect(() => {
    if (!editor) return
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && editor.isFocused) {
        e.preventDefault()
        openLink()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [editor, openLink])

  const setBlockType = (type: TextBlockType) => {
    if (type === 'paragraph') chain().setParagraph().run()
    else chain().setHeading({ level: Number(type.slice(1)) as 1 | 2 | 3 }).run()
  }

  return (
    <div className={`toolbar no-print${disabled ? ' is-disabled' : ''}`} role="toolbar" aria-label="Text formatting">
      {disabled && <span className="toolbar__hint">Click a block on the page to edit its text</span>}

      <Group>
        <select
          className="select"
          aria-label="Text style"
          disabled={disabled}
          value={state?.blockType ?? 'paragraph'}
          onChange={(e) => setBlockType(e.target.value as TextBlockType)}
        >
          <option value="paragraph">Normal text</option>
          <option value="h1">Title</option>
          <option value="h2">Heading</option>
          <option value="h3">Subheading</option>
        </select>
        <select
          className="select select--narrow"
          aria-label="Font size"
          disabled={disabled}
          value={currentPt === null ? '' : `${currentPt}pt`}
          onChange={(e) =>
            e.target.value === RESET_SIZE ? chain().unsetFontSize().run() : chain().setFontSize(e.target.value).run()
          }
        >
          {currentPt === null && (
            <option value="" disabled>
              Size
            </option>
          )}
          {sizeOptions.map((pt) => (
            <option key={pt} value={`${pt}pt`}>
              {pt} pt
            </option>
          ))}
          {state?.hasOwnSize && <option value={RESET_SIZE}>Use block size</option>}
        </select>
      </Group>
      <Sep />
      <Group>
        <ToolButton icon="bold" label="Bold (Ctrl+B)" active={state?.bold} disabled={disabled} onClick={() => chain().toggleBold().run()} />
        <ToolButton icon="italic" label="Italic (Ctrl+I)" active={state?.italic} disabled={disabled} onClick={() => chain().toggleItalic().run()} />
        <ToolButton icon="underline" label="Underline (Ctrl+U)" active={state?.underline} disabled={disabled} onClick={() => chain().toggleUnderline().run()} />
        <ToolButton icon="strike" label="Strikethrough" active={state?.strike} disabled={disabled} onClick={() => chain().toggleStrike().run()} />
        <label className={`tool tool--color${disabled ? ' is-disabled' : ''}`} title="Text colour (selection)">
          <span className="tool--color__letter" style={{ borderColor: state?.color || 'currentColor' }}>A</span>
          <input
            type="color"
            disabled={disabled}
            value={state?.color && state.color.startsWith('#') ? state.color : '#000000'}
            onChange={(e) => chain().setColor(e.target.value).run()}
          />
        </label>
        <ToolButton
          ref={linkButtonRef}
          icon="link"
          className="tool--link"
          label={state?.link ? 'Edit link (Ctrl+K)' : 'Add link (Ctrl+K)'}
          active={state?.link || linkAnchor !== null}
          disabled={disabled}
          onClick={() => (linkAnchor ? closeLink(true) : openLink())}
        />
        <ToolButton icon="clearFormat" label="Clear formatting" disabled={disabled} onClick={() => chain().unsetAllMarks().run()} />
      </Group>
      <Sep />
      <Group>
        <ToolButton icon="bulletList" label="Bullet list" active={state?.bulletList} disabled={disabled} onClick={() => chain().toggleBulletList().run()} />
        <ToolButton icon="orderedList" label="Numbered list" active={state?.orderedList} disabled={disabled} onClick={() => chain().toggleOrderedList().run()} />
      </Group>
      <Sep />
      <Group>
        <ToolButton icon="alignLeft" label="Align left" active={state?.alignLeft} disabled={disabled} onClick={() => chain().setTextAlign('left').run()} />
        <ToolButton icon="alignCenter" label="Align centre" active={state?.alignCenter} disabled={disabled} onClick={() => chain().setTextAlign('center').run()} />
        <ToolButton icon="alignRight" label="Align right" active={state?.alignRight} disabled={disabled} onClick={() => chain().setTextAlign('right').run()} />
      </Group>

      {editor && linkAnchor && <LinkPopover editor={editor} anchor={linkAnchor} onClose={closeLink} />}
    </div>
  )
}
