/** Flexbox-style direction: `row` = side by side, `column` = stacked. */
export type SplitDirection = 'row' | 'column'

export type VerticalAlign = 'start' | 'center' | 'end'

export type FontKey = 'sans' | 'serif' | 'humanist' | 'mono'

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
}
