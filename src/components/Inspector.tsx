import type { BlockStyle, FontKey, LeafNode, VerticalAlign } from '../types'
import { FONT_CATEGORIES, FONTS } from '../lib/constants'
import { useEditorContext } from '../state/EditorContext'
import { useFlow } from '../state/FlowContext'
import { ColorField } from './ColorField'
import { Icon, type IconName } from './Icon'

const ALIGN_OPTIONS: { value: VerticalAlign; icon: IconName; label: string }[] = [
  { value: 'start', icon: 'alignTop', label: 'Top' },
  { value: 'center', icon: 'alignMiddle', label: 'Middle' },
  { value: 'end', icon: 'alignBottom', label: 'Bottom' },
]

interface InspectorProps {
  block: LeafNode | null
  blockCount: number
  pageCount: number
}

export function Inspector({ block, blockCount, pageCount }: InspectorProps) {
  const { actions, splitBlock, removeBlock, isPageRoot } = useEditorContext()
  const flow = useFlow()

  if (!block) {
    return (
      <aside className="inspector no-print">
        <h2 className="inspector__title">Document</h2>
        <p className="inspector__meta">
          A4 · 210 × 297 mm · {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {blockCount}{' '}
          {blockCount === 1 ? 'block' : 'blocks'}
        </p>
        <div className="empty-hint">
          <Icon name="layout" size={28} />
          <p><strong>Select a block</strong> to change its colours, font and spacing, or split it into more parts.</p>
          <ul>
            <li>Drag the lines between blocks to resize them.</li>
            <li>Double-click a line to reset it to 50 / 50.</li>
            <li>Too much text? Click “Continue on next page” on the warning in the block.</li>
            <li>Your work saves automatically in this browser.</li>
          </ul>
        </div>
      </aside>
    )
  }

  const update = (patch: Partial<BlockStyle>) => actions.updateStyle(block.id, patch)
  const { style } = block
  const onlyBlockOnPage = isPageRoot(block.id)
  const link = flow.linkOf(block.id)

  return (
    <aside className="inspector no-print">
      <h2 className="inspector__title">Block</h2>

      <section className="inspector__section">
        <span className="field__label">Layout</span>
        <div className="button-grid">
          <button type="button" className="btn" onClick={() => splitBlock(block.id, 'row')}>
            <Icon name="splitRow" /> Split left / right
          </button>
          <button type="button" className="btn" onClick={() => splitBlock(block.id, 'column')}>
            <Icon name="splitColumn" /> Split top / bottom
          </button>
          <button type="button" className="btn" disabled={onlyBlockOnPage} onClick={() => actions.swap(block.id)}>
            <Icon name="swap" /> Swap with neighbour
          </button>
          <button type="button" className="btn btn--danger" disabled={onlyBlockOnPage} onClick={() => removeBlock(block.id)}>
            <Icon name="trash" /> Delete block
          </button>
        </div>
      </section>

      <section className="inspector__section">
        <div className="field">
          <label className="field__label" htmlFor="font-family">Font</label>
          <select
            id="font-family"
            className="select select--full"
            value={style.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value as FontKey })}
          >
            {FONT_CATEGORIES.map((category) => (
              <optgroup key={category} label={category}>
                {(Object.keys(FONTS) as FontKey[])
                  .filter((key) => FONTS[key].category === category)
                  .map((key) => (
                    <option key={key} value={key} style={{ fontFamily: FONTS[key].stack }}>
                      {FONTS[key].label}
                      {!FONTS[key].cyrillic && ' (no Cyrillic)'}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        <RangeField
          label="Base text size"
          unit="pt"
          min={7}
          max={16}
          step={0.5}
          value={style.fontSize}
          onChange={(fontSize) => update({ fontSize })}
        />
      </section>

      <section className="inspector__section">
        <ColorField label="Text colour" value={style.color} onChange={(color) => update({ color })} />
        <ColorField label="Background" value={style.background} onChange={(background) => update({ background })} />
      </section>

      {link && (
        <section className="inspector__section">
          <span className="field__label">Text flow</span>
          <p className="inspector__note">
            {link.fromPage !== null && <>This block continues the text from page {link.fromPage}. </>}
            {link.toPage !== null && <>Text that doesn’t fit continues on page {link.toPage}.</>}
          </p>
          {link.toPage !== null && (
            <button type="button" className="btn" onClick={() => flow.stopContinuing(block.id)}>
              Stop continuing on page {link.toPage}
            </button>
          )}
        </section>
      )}

      <section className="inspector__section">
        <RangeField
          label="Inner spacing"
          unit="mm"
          min={0}
          max={20}
          step={1}
          value={style.padding}
          onChange={(padding) => update({ padding })}
        />

        <div className="field">
          <span className="field__label">Vertical position</span>
          <div className="segmented" role="radiogroup" aria-label="Vertical position">
            {ALIGN_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={style.verticalAlign === opt.value}
                className={style.verticalAlign === opt.value ? 'is-active' : ''}
                onClick={() => update({ verticalAlign: opt.value })}
              >
                <Icon name={opt.icon} size={14} /> {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  )
}

function RangeField(props: {
  label: string
  unit: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}) {
  return (
    <div className="field">
      <div className="field__row">
        <span className="field__label">{props.label}</span>
        <span className="field__value">{props.value} {props.unit}</span>
      </div>
      <input
        type="range"
        className="range"
        aria-label={props.label}
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </div>
  )
}
