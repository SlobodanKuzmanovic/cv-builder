import { useRef, type ChangeEvent } from 'react'
import { MAX_TITLE_LENGTH, type SaveStatus } from '../state/useCvDocument'
import { Icon } from './Icon'
import type { Zoom } from './PageCanvas'

interface TopBarProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  saveStatus: SaveStatus
  title: string
  onTitleChange: (title: string) => void
  scale: number
  onZoom: (zoom: Zoom) => void
  onNewFromTemplate: () => void
  onNewBlank: () => void
  onExportJson: () => void
  onImportJson: (file: File) => void
  onPrint: () => void
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: 'Saved',
  saving: 'Saving…',
  unavailable: 'Not saved – browser storage unavailable',
}

export function TopBar(props: TopBarProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const zoomPercent = Math.round(props.scale * 100)

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) props.onImportJson(file)
    e.target.value = '' // allow re-importing the same file
  }

  return (
    <header className="topbar no-print">
      <div className="topbar__brand">
        <span className="logo" aria-hidden="true">CV</span>
        <span className="topbar__name">CV Builder</span>
        <input
          className="input topbar__title"
          value={props.title}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="Document name"
          aria-label="Document name"
          title="The PDF’s title and the suggested file name"
          spellCheck={false}
          onChange={(e) => props.onTitleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        <span className={`save-status save-status--${props.saveStatus}`}>
          {props.saveStatus === 'saved' && <Icon name="check" size={12} />} {STATUS_TEXT[props.saveStatus]}
        </span>
      </div>

      <div className="topbar__group">
        <button type="button" className="icon-btn" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!props.canUndo} onClick={props.onUndo}>
          <Icon name="undo" />
        </button>
        <button type="button" className="icon-btn" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!props.canRedo} onClick={props.onRedo}>
          <Icon name="redo" />
        </button>
        <span className="topbar__sep" />
        <button type="button" className="icon-btn" title="Zoom out" aria-label="Zoom out" onClick={() => props.onZoom(Math.max(0.3, props.scale - 0.1))}>
          <Icon name="minus" />
        </button>
        <button type="button" className="zoom-label" title="Fit to screen" onClick={() => props.onZoom('fit')}>
          {zoomPercent}%
        </button>
        <button type="button" className="icon-btn" title="Zoom in" aria-label="Zoom in" onClick={() => props.onZoom(Math.min(2, props.scale + 0.1))}>
          <Icon name="plus" />
        </button>
      </div>

      <div className="topbar__group">
        <button type="button" className="btn btn--ghost" onClick={props.onNewFromTemplate} title="Start from the sample layout">
          <Icon name="layout" /> <span className="hide-sm">Template</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={props.onNewBlank} title="Start with an empty page">
          <Icon name="file" /> <span className="hide-sm">Blank</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()} title="Open a saved CV (.json)">
          <Icon name="upload" /> <span className="hide-sm">Open</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={props.onExportJson} title="Save the CV as a file you can open later">
          <Icon name="download" /> <span className="hide-sm">Save file</span>
        </button>
        <button type="button" className="btn btn--primary" onClick={props.onPrint}>
          <Icon name="printer" /> PDF
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFile} />
      </div>
    </header>
  )
}
