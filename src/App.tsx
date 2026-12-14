import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import { useCvDocument, parseDocument, serializeDocument } from './state/useCvDocument'
import { EditorContext, type EditorContextValue, type FocusRequest } from './state/EditorContext'
import { countLeaves, findLeaf } from './lib/tree'
import { createBlankTemplate, createSidebarTemplate } from './lib/templates'
import { TopBar } from './components/TopBar'
import { FormatToolbar } from './components/FormatToolbar'
import { PageCanvas, type Zoom } from './components/PageCanvas'
import { Inspector } from './components/Inspector'
import { Toast, type ToastMessage } from './components/Toast'
import './styles.css'

/** Sandboxed previews (iframes) usually block printing and downloads. */
const isEmbedded = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()

const isFormField =(el: EventTarget | null) =>
  el instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)

export default function App() {
  const { root, canUndo, canRedo, saveStatus, restoreFailed, actions } = useCvDocument()
  const [rawSelectedId, setSelectedId] = useState<string | null>(null)
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null)
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null)
  const [zoom, setZoom] = useState<Zoom>('fit')
  const [scale, setScale] = useState(1)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastId = useRef(0)

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info', action?: ToastMessage['action']) => {
    toastId.current += 1
    setToast({ id: toastId.current, text, tone, action })
  }, [])
  const dismissToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    if (restoreFailed) showToast('Your saved CV could not be restored, so the template was loaded instead.', 'error')
  }, [restoreFailed, showToast])

  // If the selected block disappeared (undo, delete, import), treat it as no selection.
  const selectedBlock = findLeaf(root, rawSelectedId)
  const selectedId = selectedBlock ? rawSelectedId : null

  const deselect = useCallback(() => {
    setSelectedId(null)
    setActiveEditor(null)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }, [])

  const requestFocus = useCallback((id: string) => setFocusRequest({ id, nonce: Date.now() }), [])
  const releaseEditor = useCallback(
    (editor: Editor) => setActiveEditor((current) => (current === editor ? null : current)),
    [],
  )

  const contextValue = useMemo<EditorContextValue>(
    () => ({
      selectedId,
      select: setSelectedId,
      actions,
      focusRequest,
      requestFocus,
      setActiveEditor,
      releaseEditor,
      isRootLeaf: root.kind === 'leaf',
      splitBlock(id, direction) {
        const newId = actions.split(id, direction)
        setSelectedId(newId)
        requestFocus(newId)
      },
      removeBlock(id) {
        actions.remove(id)
        setSelectedId(null)
        setActiveEditor(null)
      },
    }),
    [selectedId, actions, focusRequest, requestFocus, releaseEditor, root.kind],
  )

  // Global shortcuts: one undo timeline for layout + text.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        deselect()
        return
      }
      const mod = e.ctrlKey || e.metaKey
      if (!mod || isFormField(e.target)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        actions.undo()
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault()
        actions.redo()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [actions, deselect])

  const replaceDocument = (next: typeof root, message: string) => {
    deselect()
    actions.replace(next)
    showToast(message, 'info', { label: 'Undo', onClick: actions.undo })
  }

  const exportJson = async () => {
    if (isEmbedded) {
      try {
        await navigator.clipboard.writeText(serializeDocument(root))
        showToast('Downloads are blocked in this preview, so the CV file was copied to your clipboard instead.')
      } catch {
        showToast('Downloads and clipboard are blocked in this preview. Run the app locally to save files.', 'error')
      }
      return
    }
    try {
      const blob = new Blob([serializeDocument(root)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'my-cv.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      showToast('Could not create the file.', 'error')
    }
  }

  const importJson = async (file: File) => {
    try {
      if (file.size > 5_000_000) throw new Error('too large')
      const parsed = parseDocument(JSON.parse(await file.text()))
      if (!parsed) throw new Error('invalid')
      replaceDocument(parsed, `Opened “${file.name}”.`)
    } catch {
      showToast('That file is not a valid CV Builder file.', 'error')
    }
  }

  const print = () => {
    deselect()
    if (isEmbedded) {
      showToast('This preview blocks the print dialog. Run the app locally (npm run dev) to export a PDF.', 'error')
      return
    }
    // Let the selection outline disappear before the print dialog snapshots the page.
    window.setTimeout(() => {
      try {
        window.print()
      } catch {
        showToast('Printing is blocked here. Open the app in its own tab and try again.', 'error')
      }
    }, 50)
  }

  return (
    <EditorContext.Provider value={contextValue}>
      <div className="app">
        <TopBar
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={actions.undo}
          onRedo={actions.redo}
          saveStatus={saveStatus}
          scale={scale}
          onZoom={setZoom}
          onNewFromTemplate={() => replaceDocument(createSidebarTemplate(), 'Loaded the sample template.')}
          onNewBlank={() => replaceDocument(createBlankTemplate(), 'Started a blank page.')}
          onExportJson={exportJson}
          onImportJson={importJson}
          onPrint={print}
        />
        <FormatToolbar editor={activeEditor && !activeEditor.isDestroyed ? activeEditor : null} />
        <main className="workspace">
          <PageCanvas root={root} zoom={zoom} onScaleChange={setScale} onBackgroundClick={deselect} />
          <Inspector block={selectedBlock} blockCount={countLeaves(root)} />
        </main>
        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    </EditorContext.Provider>
  )
}
