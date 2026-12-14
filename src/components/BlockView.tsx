import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { LeafNode } from '../types'
import { FONTS } from '../lib/constants'
import { useEditorContext } from '../state/EditorContext'
import { BlockEditor } from './BlockEditor'
import { Icon } from './Icon'

const JUSTIFY = { start: 'flex-start', center: 'center', end: 'flex-end' } as const

/**
 * Detects when the text no longer fits inside its block.
 * One long-lived observer; checks are batched per animation frame and only
 * update state when the answer changes, so fast typing can't flood React.
 */
function useOverflow() {
  const ref = useRef<HTMLDivElement>(null)
  const [overflowing, setOverflowing] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    let last: boolean | null = null
    const check = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const next = el.scrollHeight > el.clientHeight + 1
        if (next !== last) {
          last = next
          setOverflowing(next)
        }
      })
    }
    const observer = new ResizeObserver(check)
    observer.observe(el) // block resized (divider drag, padding)
    if (el.firstElementChild) observer.observe(el.firstElementChild) // text grew or shrank
    check()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return { ref, overflowing }
}

export function BlockView({ node }: { node: LeafNode }) {
  const { selectedId, select, requestFocus, splitBlock, removeBlock, actions, isRootLeaf } = useEditorContext()
  const selected = selectedId === node.id
  const { ref: contentRef, overflowing } = useOverflow()
  const { style } = node

  // Clicking the padding (outside the text) still puts the caret in the block.
  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    select(node.id)
    const target = e.target as HTMLElement
    if (!target.closest('.block-prose') && !target.closest('.block-actions')) {
      e.preventDefault()
      requestFocus(node.id)
    }
  }

  return (
    <div
      className={`block${selected ? ' is-selected' : ''}${overflowing ? ' is-overflowing' : ''}`}
      style={{
        background: style.background,
        color: style.color,
        padding: `${style.padding}mm`,
        fontFamily: FONTS[style.fontFamily].stack,
        fontSize: `${style.fontSize}pt`,
        justifyContent: JUSTIFY[style.verticalAlign],
      }}
      onMouseDown={handleMouseDown}
      data-block-id={node.id}
    >
      <div ref={contentRef} className="block__content">
        <BlockEditor blockId={node.id} html={node.content} />
      </div>

      {selected && (
        <div className="block-actions no-print" onMouseDown={(e) => e.preventDefault()}>
          <button type="button" title="Split left / right" onClick={() => splitBlock(node.id, 'row')}>
            <Icon name="splitRow" size={14} />
          </button>
          <button type="button" title="Split top / bottom" onClick={() => splitBlock(node.id, 'column')}>
            <Icon name="splitColumn" size={14} />
          </button>
          {!isRootLeaf && (
            <>
              <button type="button" title="Swap with neighbour" onClick={() => actions.swap(node.id)}>
                <Icon name="swap" size={14} />
              </button>
              <button type="button" title="Delete block" className="danger" onClick={() => removeBlock(node.id)}>
                <Icon name="trash" size={14} />
              </button>
            </>
          )}
        </div>
      )}

      {overflowing && (
        <div className="block-overflow no-print" title="Some text is hidden. Make the block bigger or the text smaller.">
          <Icon name="alert" size={12} /> Text doesn’t fit
        </div>
      )}
    </div>
  )
}
