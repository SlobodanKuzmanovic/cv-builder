import { createDocument, getHTMLFromFragment, getSchema } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import { Placeholder } from '@tiptap/extensions'
import { DOMSerializer, Fragment, type Node as PMNode } from '@tiptap/pm/model'

/** Extensions are created once and shared by every block editor (and by the flow layout below). */
export const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // Undo/redo is handled by the document history so layout + text share one timeline.
    undoRedo: false,
    // Typed addresses become links automatically; "example.com" gets https:// like the link form.
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
    code: false,
    codeBlock: false,
    blockquote: false,
    // It appends an empty paragraph after a final list or heading. In a text flow that line
    // isn't in the measured part (so the block overflows) and it would be saved into the text.
    trailingNode: false,
  }),
  TextStyle,
  Color,
  FontSize,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Placeholder.configure({ placeholder: 'Type here…' }),
]

/**
 * Same schema as every editor's, built without an editor. Used to split and join text that
 * flows across blocks; its HTML output matches `editor.getHTML()` exactly.
 */
export const schema = getSchema(EXTENSIONS)

/** Parses TipTap HTML the way `setContent` does (inert document: no scripts, no image loads). */
export function parseHtml(html: string): PMNode {
  return createDocument(html, schema)
}

/** Top-level nodes of a document, as an array. */
export function topLevelNodes(doc: PMNode): PMNode[] {
  const nodes: PMNode[] = []
  doc.forEach((node) => nodes.push(node))
  return nodes
}

/** HTML for a list of top-level nodes, `''` when empty (matching what block editors emit). */
export function serializeNodes(nodes: PMNode[]): string {
  if (nodes.length === 0) return ''
  if (nodes.length === 1 && nodes[0].isTextblock && nodes[0].content.size === 0) return ''
  return getHTMLFromFragment(Fragment.fromArray(nodes), schema)
}

/**
 * HTML for a list of top-level nodes, keeping a lone empty paragraph as `<p></p>` (so a blank
 * line that moved to the next block isn't lost when the parts are joined again).
 */
export function nodesToHtml(nodes: PMNode[]): string {
  return nodes.length === 0 ? '' : getHTMLFromFragment(Fragment.fromArray(nodes), schema)
}

/** DOM for a list of top-level nodes, built from the schema (safe: only allowed tags and attributes). */
export function renderNodes(nodes: PMNode[]): DocumentFragment | HTMLElement {
  return DOMSerializer.fromSchema(schema).serializeFragment(Fragment.fromArray(nodes))
}

const LIST_TYPES = new Set(['bulletList', 'orderedList'])
export const isList = (node: PMNode) => LIST_TYPES.has(node.type.name)
