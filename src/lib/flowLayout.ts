/**
 * Measures how much of a flowing text fits in each block of a chain. Text is split between
 * top-level paragraphs/headings, or between list items; a single paragraph is never split.
 */
import type { Node as PMNode } from '@tiptap/pm/model'
import { Fragment } from '@tiptap/pm/model'
import { isList, nodesToHtml, parseHtml, renderNodes, topLevelNodes } from './editorSchema'

export interface FrameBox {
  /** The `.block` element; a hidden measuring copy of the text is placed inside it for a moment. */
  element: HTMLElement
  /** Content box (inside the padding), in CSS px. Unaffected by the zoom transform. */
  width: number
  height: number
}

export function measureFrame(blockId: string): FrameBox | null {
  const element = document.querySelector<HTMLElement>(`.block[data-block-id="${CSS.escape(blockId)}"]`)
  if (!element) return null
  const cs = getComputedStyle(element)
  return {
    element,
    width: element.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    height: element.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
  }
}

/** A cache key: the layout only changes when the text, a block's size or a block's style does. */
export function frameKey(frame: FrameBox): string {
  return `${frame.width}x${frame.height}:${frame.element.style.cssText}`
}

/** Splits `html` over the frames, in order. The last frame gets whatever is left. */
export function splitFlow(html: string, frames: FrameBox[]): string[] {
  let remaining = topLevelNodes(parseHtml(html))
  return frames.map((frame, index) => {
    if (index === frames.length - 1 || remaining.length === 0) {
      const rest = remaining
      remaining = []
      return nodesToHtml(rest)
    }
    const [fits, rest] = cutToFit(remaining, frame)
    remaining = rest
    return nodesToHtml(fits)
  })
}

const bottom = (el: HTMLElement) => el.offsetTop + el.offsetHeight
const elementsOf = (parent: Element) => [...parent.children].filter((el) => el instanceof HTMLElement)

function cutToFit(nodes: PMNode[], frame: FrameBox): [PMNode[], PMNode[]] {
  // Same classes as the editor, so TipTap's and our prose CSS (white-space, margins…) apply;
  // font family, size and line height are inherited from the block.
  const measurer = document.createElement('div')
  measurer.className = 'ProseMirror block-prose'
  measurer.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:${frame.width}px`
  measurer.append(renderNodes(nodes))
  // Empty paragraphs are one line tall in the editor (it adds a <br>); match that.
  for (const el of measurer.querySelectorAll('p:empty, h1:empty, h2:empty, h3:empty')) el.append(document.createElement('br'))
  frame.element.append(measurer)

  try {
    const children = elementsOf(measurer)
    if (children.length !== nodes.length) return [nodes, []] // unexpected DOM: don't split
    const limit = frame.height + 1
    const k = children.findIndex((el) => bottom(el) > limit)
    if (k === -1) return [nodes, []]

    const node = nodes[k]
    if (isList(node)) {
      let j = elementsOf(children[k]).findIndex((li) => bottom(li) > limit)
      if (k === 0 && j <= 0) j = 1 // keep at least one item so the text always moves forward
      if (j > 0 && j < node.childCount) {
        const [head, tail] = splitList(node, j)
        return [[...nodes.slice(0, k), head], [tail, ...nodes.slice(k + 1)]]
      }
    }
    const cut = keepWithNext(nodes, children, k)
    return [nodes.slice(0, cut), nodes.slice(cut)]
  } finally {
    measurer.remove()
  }
}

const isHeading = (node: PMNode) => node.type.name === 'heading'

/**
 * Moves the cut earlier so a heading (and a single short line right under it, such as the dates
 * of a job) isn't left alone at the bottom of a block. Keeps at least one node, even one taller
 * than the block (it then gets the overflow badge).
 */
function keepWithNext(nodes: PMNode[], elements: HTMLElement[], cut: number): number {
  let next = cut
  const isOneLiner = (index: number) => {
    const el = elements[index]
    return nodes[index].type.name === 'paragraph' && el.offsetHeight <= parseFloat(getComputedStyle(el).lineHeight) * 1.5
  }
  if (next >= 1 && isHeading(nodes[next - 1])) next -= 1
  else if (next >= 2 && isHeading(nodes[next - 2]) && isOneLiner(next - 1)) next -= 2
  return Math.max(next, 1)
}

/** Splits a list before item `index`. A numbered list's second part continues the numbering. */
function splitList(list: PMNode, index: number): [PMNode, PMNode] {
  const items: PMNode[] = []
  list.forEach((item) => items.push(item))
  const head = list.copy(Fragment.fromArray(items.slice(0, index)))
  const tailAttrs = list.type.name === 'orderedList' ? { ...list.attrs, start: (Number(list.attrs.start) || 1) + index } : list.attrs
  const tail = list.type.create(tailAttrs, Fragment.fromArray(items.slice(index)))
  return [head, tail]
}
