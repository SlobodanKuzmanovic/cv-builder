# F06: Multiple pages

> **Status: done (2026-12-14).** What was built:
> - `CvDocument` v2 (`{ version: 2, pages }`). Old single-page saves (v1 key) and v1 JSON files are
>   migrated on load; the v1 key is left untouched as a fallback copy.
> - Tree actions run on all pages through `mapPages`, with no page id needed; new history actions
>   are `addPage`, `removePage` and `movePage`. All of them can be undone.
> - Each page has a header ("Page 2 of 3"), move up/down and delete buttons; deleting shows an
>   Undo toast. Below the last page: **Add blank page** and **Add page with same layout** (copies
>   the last page's blocks and colours, without the text). Limit: 20 pages.
> - Print: one A4 sheet per page. Checked in headless Chrome: no blank extra sheets, backgrounds
>   fill each sheet.
> - Also done along the way: unreadable saved data is copied to `cv-builder:backup` (part of H01).
>
> **Text flow: done (2026-12-15).** When a block's text doesn't fit, the "Text doesn't fit" badge
> has a **Continue on next page** button. It links the block to the empty block in the same place
> on the next page (or inserts a page with the same layout), and from then on the text flows
> automatically while typing, deleting, resizing or changing fonts. The whole text is stored in the
> first block; the split is computed when rendering. Breaks fall between paragraphs or list items
> (never inside a paragraph), and a heading plus its dates line is kept with what follows.
> "Stop continuing on page N" is in the Inspector. See CLAUDE.md, "Text flow".
>
> Not done: splitting inside a paragraph (line by line), and duplicating a page together with its
> text. The plan below is kept for reference.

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
