import { useEffect } from 'react'

export interface ToastMessage {
  id: number
  text: string
  tone: 'info' | 'error'
  action?: { label: string; onClick: () => void }
}

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return
    const handle = window.setTimeout(onDismiss, 5000)
    return () => window.clearTimeout(handle)
  }, [toast, onDismiss])

  if (!toast) return null
  return (
    <div className={`toast toast--${toast.tone} no-print`} role={toast.tone === 'error' ? 'alert' : 'status'}>
      <span>{toast.text}</span>
      {toast.action && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            toast.action?.onClick()
            onDismiss()
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button type="button" className="toast__close" aria-label="Dismiss" onClick={onDismiss}>×</button>
    </div>
  )
}
