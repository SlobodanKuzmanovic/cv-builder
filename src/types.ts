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
  /** TipTap HTML. */
  content: string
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

export interface CvDocument {
  version: 1
  root: LayoutNode
}
