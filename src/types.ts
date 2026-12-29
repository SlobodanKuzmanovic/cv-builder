/** Flexbox-style direction: `row` = side by side, `column` = stacked. */
export type SplitDirection = 'row' | 'column'

export type VerticalAlign = 'start' | 'center' | 'end'

/**
 * Bundled fonts (see FONTS in lib/constants.ts). The first four keys come from the first version
 * and are kept so saved CVs stay valid; they now point to bundled fonts.
 */
export type FontKey =
  | 'sans' // Inter
  | 'serif' // Merriweather
  | 'humanist' // Lato
  | 'mono' // JetBrains Mono
  | 'roboto'
  | 'open-sans'
  | 'montserrat'
  | 'source-sans-3'
  | 'pt-sans'
  | 'poppins'
  | 'raleway'
  | 'lora'
  | 'pt-serif'
  | 'playfair-display'
  | 'eb-garamond'
  | 'source-serif-4'

export interface BlockStyle {
  background: string
  color: string
  fontFamily: FontKey
  /** Base font size in points (headings scale relative to it). */
  fontSize: number
  /** Inner padding in millimetres. */
  padding: number
  verticalAlign: VerticalAlign
}

export interface LeafNode {
  kind: 'leaf'
  id: string
  style: BlockStyle
  /**
   * TipTap HTML. For a chain of linked blocks (see `flowTo`) the first block holds the whole
   * text and the following blocks keep `''`; what each block shows is computed when rendering.
   */
  content: string
  /** Id of the block where text that doesn't fit here continues (usually on the next page). */
  flowTo?: string
}

export interface SplitNode {
  kind: 'split'
  id: string
  direction: SplitDirection
  /** Share of space taken by the first child, 0..1. */
  ratio: number
  children: [LayoutNode, LayoutNode]
}

export type LayoutNode = LeafNode | SplitNode

/** One A4 page with its own layout tree. */
export interface CvPage {
  id: string
  root: LayoutNode
}

/**
 * Stored / exported document. Version 1 had a single `root` instead of `pages`;
 * `parseDocument` still reads it.
 */
export interface CvDocument {
  version: 2
  pages: CvPage[]
  /** Document name: the PDF's title and the suggested file name. Optional (older files lack it). */
  title?: string
}
