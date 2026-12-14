import type { BlockStyle, FontKey } from '../types'

export const A4_MM = { width: 210, height: 297 } as const
export const PX_PER_MM = 96 / 25.4

export const MIN_RATIO = 0.05
export const MAX_RATIO = 0.95
export const SNAP_POINTS = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4]
export const SNAP_DISTANCE = 0.012

export const FONTS: Record<FontKey, { label: string; stack: string }> = {
  sans: {
    label: 'Modern sans',
    stack: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  humanist: {
    label: 'Humanist',
    stack: '"Gill Sans", "Gill Sans MT", Optima, Candara, "Trebuchet MS", sans-serif',
  },
  serif: {
    label: 'Classic serif',
    stack: 'Georgia, Cambria, "Times New Roman", Times, serif',
  },
  mono: {
    label: 'Monospace',
    stack: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
  },
}

export const SWATCHES = [
  '#ffffff', '#f8fafc', '#f1f5f9', '#e2e8f0',
  '#0f172a', '#1e293b', '#334155', '#64748b',
  '#1e3a8a', '#2563eb', '#0f766e', '#15803d',
  '#b45309', '#b91c1c', '#9d174d', '#6d28d9',
  '#fef3c7', '#dcfce7', '#dbeafe', '#fce7f3',
]

export const FONT_SIZES_PT = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40]

export const DEFAULT_STYLE: BlockStyle = {
  background: '#ffffff',
  color: '#1e293b',
  fontFamily: 'sans',
  fontSize: 10,
  padding: 6,
  verticalAlign: 'start',
}

export const MAX_PAGES = 20

export const STORAGE_KEY = 'cv-builder:document:v2'
/** Single-page documents saved before multi-page support. Read once, never written. */
export const LEGACY_STORAGE_KEY = 'cv-builder:document:v1'
/** Unreadable saved data is copied here before the template replaces it. */
export const BACKUP_STORAGE_KEY = 'cv-builder:backup'
