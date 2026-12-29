import type { BlockStyle, FontKey } from '../types'

export const A4_MM = { width: 210, height: 297 } as const
export const PX_PER_MM = 96 / 25.4

export const MIN_RATIO = 0.05
export const MAX_RATIO = 0.95
export const SNAP_POINTS = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4]
export const SNAP_DISTANCE = 0.012

export type FontCategory = 'Sans-serif' | 'Serif' | 'Monospace'

interface FontInfo {
  label: string
  stack: string
  category: FontCategory
  /** False when the font has no Cyrillic letters (the browser then falls back for Cyrillic text). */
  cyrillic: boolean
}

const font = (family: string, category: FontCategory, cyrillic = true): FontInfo => ({
  label: family,
  stack: `"${family}", ${category === 'Serif' ? 'Georgia, serif' : category === 'Monospace' ? 'Consolas, monospace' : 'system-ui, sans-serif'}`,
  category,
  cyrillic,
})

/**
 * Self-hosted, OFL-licensed fonts (files in public/fonts, loaded by src/fonts.css). Every machine
 * renders and prints the CV the same way. Keep in sync with scripts/fetch-fonts.mjs.
 */
export const FONTS: Record<FontKey, FontInfo> = {
  sans: font('Inter', 'Sans-serif'),
  roboto: font('Roboto', 'Sans-serif'),
  'open-sans': font('Open Sans', 'Sans-serif'),
  humanist: font('Lato', 'Sans-serif', false),
  montserrat: font('Montserrat', 'Sans-serif'),
  'source-sans-3': font('Source Sans 3', 'Sans-serif'),
  'pt-sans': font('PT Sans', 'Sans-serif'),
  poppins: font('Poppins', 'Sans-serif', false),
  raleway: font('Raleway', 'Sans-serif'),
  serif: font('Merriweather', 'Serif'),
  lora: font('Lora', 'Serif'),
  'pt-serif': font('PT Serif', 'Serif'),
  'playfair-display': font('Playfair Display', 'Serif'),
  'eb-garamond': font('EB Garamond', 'Serif'),
  'source-serif-4': font('Source Serif 4', 'Serif'),
  mono: font('JetBrains Mono', 'Monospace'),
}

export const FONT_CATEGORIES: FontCategory[] = ['Sans-serif', 'Serif', 'Monospace']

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
