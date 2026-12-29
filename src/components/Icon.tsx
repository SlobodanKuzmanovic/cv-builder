/** Tiny inline icon set (lucide-style strokes) so we don't need an icon dependency. */
const PATHS = {
  splitRow: 'M3 4h18v16H3z M12 4v16',
  splitColumn: 'M3 4h18v16H3z M3 12h18',
  trash: 'M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3',
  swap: 'M7 4 3 8l4 4 M3 8h14 M17 20l4-4-4-4 M21 16H7',
  undo: 'M9 14 4 9l5-5 M4 9h11a5 5 0 0 1 0 10h-4',
  redo: 'M15 14l5-5-5-5 M20 9H9a5 5 0 0 0 0 10h4',
  bold: 'M7 4h6a4 4 0 0 1 0 8H7z M7 12h7a4 4 0 0 1 0 8H7z',
  italic: 'M19 4h-9 M14 20H5 M15 4 9 20',
  underline: 'M6 4v6a6 6 0 0 0 12 0V4 M4 21h16',
  strike: 'M16 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H7 M4 12h16',
  bulletList: 'M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01',
  orderedList: 'M10 6h10 M10 12h10 M10 18h10 M4 6h1v4 M4 10h2 M6 18H4c0-1 2-2 2-3s-1-1.5-2-1',
  alignLeft: 'M3 6h18 M3 12h12 M3 18h15',
  alignCenter: 'M3 6h18 M6 12h12 M4.5 18h15',
  alignRight: 'M3 6h18 M9 12h12 M6 18h15',
  link: 'M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5 M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5',
  clearFormat: 'M4 7V4h16v3 M9 20h6 M12 4v16 M3 3l18 18',
  download: 'M12 3v12 M7 10l5 5 5-5 M5 21h14',
  upload: 'M12 21V9 M7 14l5-5 5 5 M5 3h14',
  printer: 'M6 9V3h12v6 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v7H6z',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  layout: 'M3 3h18v18H3z M9 3v18 M9 10h12',
  file: 'M14 3H6v18h12V7z M14 3v4h4',
  alignTop: 'M4 3h16 M12 7v14 M8 11l4-4 4 4',
  alignMiddle: 'M4 12h16 M12 3v5 M12 16v5 M9 6l3 2 3-2 M9 18l3-2 3 2',
  alignBottom: 'M4 21h16 M12 3v14 M8 13l4 4 4-4',
  check: 'M5 12l5 5L20 7',
  arrowUp: 'M12 19V5 M5 12l7-7 7 7',
  arrowDown: 'M12 5v14 M19 12l-7 7-7-7',
  copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
  alert: 'M12 9v4 M12 17h.01 M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
