# F06: Multiple pages

**Effort:** L · **Depends on:** [H04](../hardening/04-validation-and-migrations.md) (needs a v1 → v2
migration)

## Goal
A CV with 2 or more A4 pages, each with its own split tree.

## Data model (v2)
```ts
interface CvPage { id: string; root: LayoutNode }
interface CvDocument { version: 2; pages: CvPage[] /* + later: settings, name, theme */ }
```
Migration v1 → v2: `{ version: 2, pages: [{ id: createId(), root: v1.root }] }`.

## Changes
- History: `present` becomes the whole document, not one root. Tree actions get a `pageId`, or the
  operations search all pages (ids are unique across the document). New actions: `addPage`,
  `removePage`, `movePage`, `duplicatePage`.
- PageCanvas: render the pages one below another, each `210mm × 297mm`, with a gap and a "Page 2"
  label on screen only.
- Print CSS: `.page { break-after: page }`, except after the last page. Remove the gap and shadows.
- The UI: "Add page" (blank, or a copy of the current layout), delete a page, reorder pages.
- `STORAGE_KEY` → `cv-builder:document:v2`, reading the v1 key as a fallback.

## Not included (hard)
Text that **flows automatically** from one page to the next. Blocks have fixed sizes, so flowing text
between blocks or pages would need a layout engine. The "Text doesn't fit" badge stays. A possible
middle step: "Move overflowing text to a new block on the next page" as a manual action.

## Files
`types.ts`, `lib/tree.ts`, `state/history.ts`, `state/useCvDocument.ts`, `App.tsx`,
`PageCanvas.tsx`, `Inspector.tsx` (page settings), `TopBar.tsx`, `styles.css`, `CLAUDE.md`.
