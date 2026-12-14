import type { CvPage, LayoutNode, LeafNode } from '../types'
import { MAX_PAGES } from './constants'
import { countLeaves, createId, findLeaf, isLayoutNode, isRecord } from './tree'

export function createPage(root: LayoutNode): CvPage {
  return { id: createId(), root }
}

/**
 * Applies a tree operation to every page. Node ids are unique across the document, so at most
 * one page changes; unchanged pages (and the array itself, if nothing changed) keep identity,
 * which the history reducer relies on to skip no-op edits.
 */
export function mapPages(pages: CvPage[], fn: (root: LayoutNode) => LayoutNode): CvPage[] {
  let changed = false
  const next = pages.map((page) => {
    const root = fn(page.root)
    if (root === page.root) return page
    changed = true
    return { ...page, root }
  })
  return changed ? next : pages
}

export function findLeafInPages(pages: CvPage[], id: string | null): LeafNode | null {
  if (!id) return null
  for (const page of pages) {
    const leaf = findLeaf(page.root, id)
    if (leaf) return leaf
  }
  return null
}

export function countLeavesInPages(pages: CvPage[]): number {
  return pages.reduce((total, page) => total + countLeaves(page.root), 0)
}

export function insertPage(pages: CvPage[], index: number, page: CvPage): CvPage[] {
  if (pages.length >= MAX_PAGES) return pages
  const next = pages.slice()
  next.splice(Math.max(0, Math.min(index, pages.length)), 0, page)
  return next
}

/** The last page can't be removed. */
export function removePage(pages: CvPage[], pageId: string): CvPage[] {
  if (pages.length <= 1) return pages
  const next = pages.filter((page) => page.id !== pageId)
  return next.length === pages.length ? pages : next
}

export function movePage(pages: CvPage[], pageId: string, delta: -1 | 1): CvPage[] {
  const from = pages.findIndex((page) => page.id === pageId)
  const to = from + delta
  if (from < 0 || to < 0 || to >= pages.length) return pages
  const next = pages.slice()
  next[from] = pages[to]
  next[to] = pages[from]
  return next
}

export function isPageList(v: unknown): v is CvPage[] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.length <= MAX_PAGES &&
    v.every((page) => isRecord(page) && typeof page.id === 'string' && isLayoutNode(page.root))
  )
}
