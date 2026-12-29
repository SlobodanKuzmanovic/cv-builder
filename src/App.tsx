import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import { useCvDocument, parseDocument, parseTitle, serializeDocument } from './state/useCvDocument'
import { EditorContext, type EditorContextValue, type FocusRequest } from './state/EditorContext'
import type { CvPage } from './types'
import { cloneLayout, firstLeafId } from './lib/tree'
import { countLeavesInPages, createPage, findLeafInPages } from './lib/pages'
import { createBlankTemplate, createSidebarTemplate } from './lib/templates'
import { TopBar } from './components/TopBar'
import { FormatToolbar } from './components/FormatToolbar'
import { PageCanvas, type Zoom } from './components/PageCanvas'
import { Inspector } from './components/Inspector'
import { Toast, type ToastMessage } from './components/Toast'
import { FlowProvider } from './components/FlowProvider'
import './styles.css'

/** Sandboxed previews (iframes) usually block printing and downloads. */
const isEmbedded = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()

const APP_NAME = 'CV Builder'

/** A safe file name from the document name: no characters Windows or macOS refuse. */
const fileNameFrom = (title: string) => title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'my-cv'

const isFormField =(el: EventTarget | null) =>
  el instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)

export default function App() {
  const { pages, title, setTitle, canUndo, canRedo, saveStatus, restoreFailed, actions } = useCvDocument()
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
  const showError = useCallback((text: string) => showToast(text, 'error'), [showToast])

  useEffect(() => {
    if (restoreFailed) {
      showToast(
        'Your saved CV could not be restored, so the template was loaded instead. A copy of the old data was kept in this browser’s storage.',
        'error',
      )
    }
  }, [restoreFailed, showToast])

  // The browser uses the page title as the PDF's Title (what PDF viewers show) and as the file
  // name the print dialog suggests, so it follows the document name.
  useEffect(() => {
    document.title = title.trim() || APP_NAME
  }, [title])

  // If the selected block disappeared (undo, delete, import), treat it as no selection.
  const selectedBlock = findLeafInPages(pages, rawSelectedId)
  const selectedId = selectedBlock ? rawSelectedId : null

  // Keyed by the page roots' ids (not `pages`) so typing doesn't create a new context value.
  const pageRootKey = pages.map((page) => page.root.id).join(' ')
  const isPageRoot = useMemo(() => {
    const ids = new Set(pageRootKey.split(' '))
    return (id: string) => ids.has(id)
  }, [pageRootKey])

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
      isPageRoot,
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
    [selectedId, actions, focusRequest, requestFocus, releaseEditor, isPageRoot],
  )

  // Global shortcuts: one undo timeline for layout + text.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // In a form field (e.g. the link form) Escape belongs to that field's own UI.
        if (!isFormField(e.target)) deselect()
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

  const replaceDocument = (next: CvPage[], message: string) => {
    deselect()
    actions.replace(next)
    showToast(message, 'info', { label: 'Undo', onClick: actions.undo })
  }

  /** `copy` repeats the last page's layout and colours (without text), e.g. to continue a sidebar. */
  const addPage = (layout: 'blank' | 'copy') => {
    const last = pages[pages.length - 1]
    const root = layout === 'copy' && last ? cloneLayout(last.root) : createBlankTemplate()
    actions.addPage(pages.length, root)
    const leafId = firstLeafId(root)
    setSelectedId(leafId)
    requestFocus(leafId)
  }

  const removePage = (pageId: string) => {
    const index = pages.findIndex((page) => page.id === pageId)
    actions.removePage(pageId)
    showToast(`Page ${index + 1} deleted.`, 'info', { label: 'Undo', onClick: actions.undo })
  }

  const exportJson = async () => {
    if (isEmbedded) {
      try {
        await navigator.clipboard.writeText(serializeDocument(pages, title))
        showToast('Downloads are blocked in this preview, so the CV file was copied to your clipboard instead.')
      } catch {
        showToast('Downloads and clipboard are blocked in this preview. Run the app locally to save files.', 'error')
      }
      return
    }
    try {
      const blob = new Blob([serializeDocument(pages, title)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileNameFrom(title)}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      showToast('Could not create the file.', 'error')
    }
  }

  const importJson = async (file: File) => {
    try {
      if (file.size > 5_000_000) throw new Error('too large')
      const value: unknown = JSON.parse(await file.text())
      const parsed = parseDocument(value)
      if (!parsed) throw new Error('invalid')
      // Files saved before document names existed get their file name instead.
      setTitle(parseTitle(value) || file.name.replace(/\.json$/i, ''))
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
    // Let the selection outline disappear before the print dialog snapshots the page, and wait
    // for fonts still downloading (e.g. a Cyrillic part), or the PDF would use a fallback font.
    window.setTimeout(() => {
      void document.fonts.ready.then(() => {
        try {
          window.print()
        } catch {
          showToast('Printing is blocked here. Open the app in its own tab and try again.', 'error')
        }
      })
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
          title={title}
          onTitleChange={setTitle}
          scale={scale}
          onZoom={setZoom}
          onNewFromTemplate={() => replaceDocument([createPage(createSidebarTemplate())], 'Loaded the sample template.')}
          onNewBlank={() => replaceDocument([createPage(createBlankTemplate())], 'Started a blank CV.')}
          onExportJson={exportJson}
          onImportJson={importJson}
          onPrint={print}
        />
        <FormatToolbar editor={activeEditor && !activeEditor.isDestroyed ? activeEditor : null} />
        <FlowProvider pages={pages} actions={actions} notify={showError}>
        <main className="workspace">
          <PageCanvas
            pages={pages}
            zoom={zoom}
            onScaleChange={setScale}
            onBackgroundClick={deselect}
            onAddPage={addPage}
            onRemovePage={removePage}
            onMovePage={actions.movePage}
          />
          <Inspector block={selectedBlock} blockCount={countLeavesInPages(pages)} pageCount={pages.length} />
        </main>
        </FlowProvider>
        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    </EditorContext.Provider>
  )
}
