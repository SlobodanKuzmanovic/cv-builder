import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { SplitNode } from '../types'
import { SNAP_DISTANCE, SNAP_POINTS } from '../lib/constants'
import { clampRatio } from '../lib/tree'
import { useEditorContext } from '../state/EditorContext'
import { LayoutNodeView } from './LayoutNodeView'

function snap(ratio: number): number {
  const target = SNAP_POINTS.find((p) => Math.abs(p - ratio) < SNAP_DISTANCE)
  return clampRatio(target ?? ratio)
}

export function SplitView({ node }: { node: SplitNode }) {
  const { actions } = useEditorContext()
  const containerRef = useRef<HTMLDivElement>(null)
  // Local ratio while dragging, so a drag is a single undo step.
  const [dragRatio, setDragRatio] = useState<number | null>(null)
  const isRow = node.direction === 'row'
  const ratio = dragRatio ?? node.ratio
  const percent = `${ratio * 100}%`

  const ratioFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return node.ratio
    const raw = isRow ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height
    return e.altKey ? clampRatio(raw) : snap(raw)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragRatio(node.ratio)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragRatio !== null) setDragRatio(ratioFromPointer(e))
  }
  const endDrag = () => {
    if (dragRatio !== null && dragRatio !== node.ratio) actions.setRatio(node.id, dragRatio)
    setDragRatio(null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const decrease = isRow ? 'ArrowLeft' : 'ArrowUp'
    const increase = isRow ? 'ArrowRight' : 'ArrowDown'
    const step = e.shiftKey ? 0.05 : 0.01
    if (e.key === decrease) actions.setRatio(node.id, node.ratio - step)
    else if (e.key === increase) actions.setRatio(node.id, node.ratio + step)
    else return
    e.preventDefault()
  }

  return (
    <div ref={containerRef} className={`split split--${node.direction}`}>
      <div className="split__pane" style={{ flex: `0 0 ${percent}` }}>
        <LayoutNodeView node={node.children[0]} />
      </div>
      <div className="split__pane" style={{ flex: '1 1 0' }}>
        <LayoutNodeView node={node.children[1]} />
      </div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation={isRow ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={5}
        aria-valuemax={95}
        aria-label="Resize blocks"
        title="Drag to resize · double-click to reset · hold Alt to disable snapping"
        className={`divider no-print${dragRatio !== null ? ' is-dragging' : ''}`}
        style={isRow ? { left: percent } : { top: percent }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => actions.setRatio(node.id, 0.5)}
        onKeyDown={onKeyDown}
      >
        {dragRatio !== null && <span className="divider__label">{Math.round(ratio * 100)}%</span>}
      </div>
    </div>
  )
}
