import { useLayoutEffect, useRef, useState } from 'react'
import type { LayoutNode } from '../types'
import { A4_MM, PX_PER_MM } from '../lib/constants'
import { LayoutNodeView } from './LayoutNodeView'

export type Zoom = 'fit' | number

const PAGE_PX = { width: A4_MM.width * PX_PER_MM, height: A4_MM.height * PX_PER_MM }
const CANVAS_GUTTER = 48

interface PageCanvasProps {
  root: LayoutNode
  zoom: Zoom
  onScaleChange: (scale: number) => void
  onBackgroundClick: () => void
}

export function PageCanvas({ root, zoom, onScaleChange, onBackgroundClick }: PageCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [fitScale, setFitScale] = useState(1)

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const measure = () => {
      const available = el.clientWidth - CANVAS_GUTTER
      setFitScale(Math.max(0.3, Math.min(1.15, available / PAGE_PX.width)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const scale = zoom === 'fit' ? fitScale : zoom

  useLayoutEffect(() => onScaleChange(scale), [scale, onScaleChange])

  return (
    <div
      ref={containerRef}
      className="canvas"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onBackgroundClick()
      }}
    >
      <div className="page-scaler" style={{ width: PAGE_PX.width * scale, height: PAGE_PX.height * scale }}>
        <div className="page" style={{ transform: `scale(${scale})` }}>
          <LayoutNodeView node={root} />
        </div>
      </div>
    </div>
  )
}
