import { useEditorState, type Editor } from '@tiptap/react'
import type { ReactNode } from 'react'
import { FONT_SIZES_PT } from '../lib/constants'
import { Icon, type IconName } from './Icon'

type TextBlockType = 'paragraph' | 'h1' | 'h2' | 'h3'

function ToolButton({
  icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: IconName
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`tool${active ? ' is-active' : ''}`}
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
        alignLeft: editor.isActive({ textAlign: 'left' }) || !['center', 'right'].some((a) => editor.isActive({ textAlign: a })),
        alignCenter: editor.isActive({ textAlign: 'center' }),
        alignRight: editor.isActive({ textAlign: 'right' }),
        color: attrs.color ?? '',
        fontSize: attrs.fontSize ?? '',
      }
    },
  })

  const disabled = !state || !editor
  const chain = () => editor!.chain().focus()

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
          value={state?.fontSize ?? ''}
          onChange={(e) =>
            e.target.value ? chain().setFontSize(e.target.value).run() : chain().unsetFontSize().run()
          }
        >
          <option value="">Size</option>
          {FONT_SIZES_PT.map((pt) => (
            <option key={pt} value={`${pt}pt`}>{pt} pt</option>
          ))}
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
    </div>
  )
}
