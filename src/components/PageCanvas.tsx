import { useLayoutEffect, useRef, useState } from 'react'
import type { CvPage } from '../types'
import { A4_MM, MAX_PAGES, PX_PER_MM } from '../lib/constants'
import { Icon } from './Icon'
import { LayoutNodeView } from './LayoutNodeView'

export type Zoom = 'fit' | number

const PAGE_PX = { width: A4_MM.width * PX_PER_MM, height: A4_MM.height * PX_PER_MM }
const CANVAS_GUTTER = 48

interface PageCanvasProps {
  pages: CvPage[]
  zoom: Zoom
  onScaleChange: (scale: number) => void
  onBackgroundClick: () => void
  onAddPage: (layout: 'blank' | 'copy') => void
  onRemovePage: (pageId: string) => void
  onMovePage: (pageId: string, delta: -1 | 1) => void
}

export function PageCanvas({
  pages,
  zoom,
  onScaleChange,
  onBackgroundClick,
  onAddPage,
  onRemovePage,
  onMovePage,
}: PageCanvasProps) {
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

  const count = pages.length
  const canAdd = count < MAX_PAGES

  return (
    <div
      ref={containerRef}
      className="canvas"
      onMouseDown={(e) => {
        // Anywhere outside the pages and the page controls counts as "background".
        if (e.target instanceof Element && !e.target.closest('.page, button')) onBackgroundClick()
      }}
    >
      <div className="pages" style={{ width: PAGE_PX.width * scale }}>
        {pages.map((page, index) => (
          <section key={page.id} className="page-frame" aria-label={`Page ${index + 1} of ${count}`}>
            <div className="page-header no-print">
              <span className="page-header__label">
                Page {index + 1}
                {count > 1 && ` of ${count}`}
              </span>
              {count > 1 && (
                <div className="page-header__actions">
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    title="Move page up"
                    aria-label={`Move page ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => onMovePage(page.id, -1)}
                  >
                    <Icon name="arrowUp" size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    title="Move page down"
                    aria-label={`Move page ${index + 1} down`}
                    disabled={index === count - 1}
                    onClick={() => onMovePage(page.id, 1)}
                  >
                    <Icon name="arrowDown" size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm icon-btn--danger"
                    title="Delete page"
                    aria-label={`Delete page ${index + 1}`}
                    onClick={() => onRemovePage(page.id)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              )}
            </div>

            <div className="page-scaler" style={{ width: PAGE_PX.width * scale, height: PAGE_PX.height * scale }}>
              <div className="page" style={{ transform: `scale(${scale})` }}>
                <LayoutNodeView node={page.root} />
              </div>
            </div>
          </section>
        ))}

        <div className="add-page no-print">
          <button type="button" className="btn" disabled={!canAdd} onClick={() => onAddPage('blank')}>
            <Icon name="plus" /> Add blank page
          </button>
          <button
            type="button"
            className="btn"
            disabled={!canAdd}
            title="Repeats the last page’s blocks and colours, without the text"
            onClick={() => onAddPage('copy')}
          >
            <Icon name="copy" /> Add page with same layout
          </button>
        </div>
      </div>
    </div>
  )
}
