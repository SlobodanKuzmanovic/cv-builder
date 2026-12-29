import type { BlockStyle, LayoutNode, LeafNode, SplitDirection, SplitNode } from '../types'
import { DEFAULT_STYLE, FONTS, MAX_RATIO, MIN_RATIO } from './constants'

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createLeaf(style: Partial<BlockStyle> = {}, content = ''): LeafNode {
  return { kind: 'leaf', id: createId(), style: { ...DEFAULT_STYLE, ...style }, content }
}

export function clampRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0.5
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio))
}

/** Returns a new tree where the node with `id` is replaced by `fn(node)`. Unchanged branches keep identity. */
function mapNode(root: LayoutNode, id: string, fn: (node: LayoutNode) => LayoutNode): LayoutNode {
  if (root.id === id) return fn(root)
  if (root.kind === 'leaf') return root
  const [a, b] = root.children
  const nextA = mapNode(a, id, fn)
  const nextB = nextA === a ? mapNode(b, id, fn) : b
  if (nextA === a && nextB === b) return root
  return { ...root, children: [nextA, nextB] }
}

export function findNode(root: LayoutNode, id: string): LayoutNode | null {
  if (root.id === id) return root
  if (root.kind === 'leaf') return null
  return findNode(root.children[0], id) ?? findNode(root.children[1], id)
}

export function findLeaf(root: LayoutNode, id: string | null): LeafNode | null {
  if (!id) return null
  const node = findNode(root, id)
  return node?.kind === 'leaf' ? node : null
}

export function countLeaves(root: LayoutNode): number {
  return root.kind === 'leaf' ? 1 : countLeaves(root.children[0]) + countLeaves(root.children[1])
}

/** The first block in reading order (top / left). */
export function firstLeafId(node: LayoutNode): string {
  return node.kind === 'leaf' ? node.id : firstLeafId(node.children[0])
}

/** Copies a layout (structure, ratios and styles) with fresh ids and empty text. */
export function cloneLayout(node: LayoutNode): LayoutNode {
  if (node.kind === 'leaf') return { kind: 'leaf', id: createId(), style: { ...node.style }, content: '' }
  return { ...node, id: createId(), children: [cloneLayout(node.children[0]), cloneLayout(node.children[1])] }
}

/**
 * Splits a leaf in two. The original block keeps its content and becomes the
 * first child; the new empty block inherits its style.
 */
export function splitLeaf(
  root: LayoutNode,
  id: string,
  direction: SplitDirection,
  newLeafId: string,
  splitId: string,
): LayoutNode {
  return mapNode(root, id, (node) => {
    if (node.kind !== 'leaf') return node
    const sibling: LeafNode = { kind: 'leaf', id: newLeafId, style: { ...node.style }, content: '' }
    const split: SplitNode = { kind: 'split', id: splitId, direction, ratio: 0.5, children: [node, sibling] }
    return split
  })
}

/** Removes a node; its parent split collapses into the remaining sibling. The root can't be removed. */
export function removeNode(root: LayoutNode, id: string): LayoutNode {
  if (root.kind === 'leaf' || root.id === id) return root
  const [a, b] = root.children
  if (a.id === id) return b
  if (b.id === id) return a
  const nextA = removeNode(a, id)
  const nextB = nextA === a ? removeNode(b, id) : b
  if (nextA === a && nextB === b) return root
  return { ...root, children: [nextA, nextB] }
}

/** Child indexes leading from `root` to the node with `id`, or null. */
export function pathTo(root: LayoutNode, id: string): number[] | null {
  if (root.id === id) return []
  if (root.kind === 'leaf') return null
  for (const index of [0, 1] as const) {
    const rest = pathTo(root.children[index], id)
    if (rest) return [index, ...rest]
  }
  return null
}

export function nodeAtPath(root: LayoutNode, path: number[]): LayoutNode | null {
  let node: LayoutNode = root
  for (const index of path) {
    if (node.kind === 'leaf') return null
    node = node.children[index === 0 ? 0 : 1]
  }
  return node
}

/** Changes a leaf's text and/or flow link. Returns the same tree if nothing changed. */
export function patchLeaf(root: LayoutNode, id: string, patch: Partial<Pick<LeafNode, 'content' | 'flowTo'>>): LayoutNode {
  return mapNode(root, id, (node) => {
    if (node.kind !== 'leaf') return node
    const changed = (Object.keys(patch) as (keyof typeof patch)[]).some((key) => node[key] !== patch[key])
    return changed ? { ...node, ...patch } : node
  })
}

export function setRatio(root: LayoutNode, id: string, ratio: number): LayoutNode {
  return mapNode(root, id, (node) =>
    node.kind === 'split' ? { ...node, ratio: clampRatio(ratio) } : node,
  )
}

export function updateLeafStyle(root: LayoutNode, id: string, patch: Partial<BlockStyle>): LayoutNode {
  return mapNode(root, id, (node) =>
    node.kind === 'leaf' ? { ...node, style: { ...node.style, ...patch } } : node,
  )
}

export function updateLeafContent(root: LayoutNode, id: string, content: string): LayoutNode {
  return mapNode(root, id, (node) =>
    node.kind === 'leaf' && node.content !== content ? { ...node, content } : node,
  )
}

/** Swaps the two children of the split that directly contains `id`. */
export function swapWithSibling(root: LayoutNode, id: string): LayoutNode {
  if (root.kind === 'leaf') return root
  const [a, b] = root.children
  if (a.id === id || b.id === id) return { ...root, children: [b, a], ratio: 1 - root.ratio }
  const nextA = swapWithSibling(a, id)
  const nextB = nextA === a ? swapWithSibling(b, id) : b
  if (nextA === a && nextB === b) return root
  return { ...root, children: [nextA, nextB] }
}

// ---------- Validation (for localStorage + JSON import) ----------

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function isStyle(v: unknown): v is BlockStyle {
  return (
    isRecord(v) &&
    typeof v.background === 'string' &&
    typeof v.color === 'string' &&
    typeof v.fontFamily === 'string' &&
    Object.hasOwn(FONTS, v.fontFamily) && // not `in`: that would accept "toString" etc.
    typeof v.fontSize === 'number' &&
    typeof v.padding === 'number' &&
    (v.verticalAlign === 'start' || v.verticalAlign === 'center' || v.verticalAlign === 'end')
  )
}

export function isLayoutNode(v: unknown, depth = 0): v is LayoutNode {
  if (!isRecord(v) || typeof v.id !== 'string' || depth > 64) return false
  if (v.kind === 'leaf') {
    return (
      typeof v.content === 'string' &&
      isStyle(v.style) &&
      (v.flowTo === undefined || typeof v.flowTo === 'string')
    )
  }
  if (v.kind === 'split') {
    return (
      (v.direction === 'row' || v.direction === 'column') &&
      typeof v.ratio === 'number' &&
      Array.isArray(v.children) &&
      v.children.length === 2 &&
      isLayoutNode(v.children[0], depth + 1) &&
      isLayoutNode(v.children[1], depth + 1)
    )
  }
  return false
}
