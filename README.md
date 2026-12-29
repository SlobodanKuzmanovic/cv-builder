# CV Builder — prototype

A4 pages you can split into as many blocks as you like, with as many pages as you need. Text that
doesn't fit in a block can continue in the same block on the next page. Every block has its own rich text,
background, text colour, font, size, spacing and vertical position. Export to PDF via the browser.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build in dist/
npm run build:single # one self-contained dist-single/index.html (for sharing a demo)
npm run typecheck && npm run lint
node scripts/fetch-fonts.mjs  # re-download the bundled fonts (only needed to change the font list)
```

**Fonts:** 16 free (OFL) fonts are bundled and self-hosted in `public/fonts/`. See
`public/fonts/LICENSES.md` and `docs/research/fonts-and-licences.md`.

**PDF:** click **PDF** → in the print dialog choose *Save as PDF*, paper A4, margins *None*,
and tick *Background graphics*. The PDF keeps real, selectable text (good for ATS systems).

## How it works

A document is a list of pages (`{ version: 2, pages: [{ id, root }] }`). Each page is a
**binary split tree** (`src/types.ts`):

```ts
type LayoutNode =
  | { kind: 'leaf';  id; style: BlockStyle; content: string /* TipTap HTML */ }
  | { kind: 'split'; id; direction: 'row' | 'column'; ratio: number; children: [LayoutNode, LayoutNode] }
```

Splitting a block replaces it with a `split` whose children are the old block and a new empty one.
Deleting a block collapses its parent split into the sibling. A split renders as a flexbox whose
first pane takes `ratio` of the space; the divider between them is draggable.

```
src/
  types.ts                 data model
  lib/tree.ts              pure, immutable tree operations + validation
  lib/pages.ts             page list operations (add, remove, move) + validation
  lib/templates.ts         sample + blank layouts
  lib/constants.ts         A4 size, fonts, swatches, defaults
  state/history.ts         undo/redo reducer (typing & colour drags coalesce into one step)
  state/useCvDocument.ts   document state, autosave to localStorage, import/export helpers
  state/EditorContext.tsx  selection, active TipTap editor, focus requests
  components/
    PageCanvas.tsx         A4 page, zoom-to-fit
    LayoutNodeView.tsx     recursive renderer
    SplitView.tsx          two panes + draggable/keyboard-accessible divider (snaps to ¼ ⅓ ½ ⅔ ¾)
    BlockView.tsx          one block: styles, quick actions, "text doesn't fit" warning
    BlockEditor.tsx        TipTap editor per block
    FormatToolbar.tsx      formatting for the focused block (useEditorState)
    Inspector.tsx          block settings panel
    TopBar.tsx, Toast.tsx, ColorField.tsx, Icon.tsx
```

### Design decisions

- **One undo timeline** for layout and text: TipTap's own history is disabled and Ctrl+Z / Ctrl+Shift+Z
  go through the document reducer, so undo never gets out of sync between text and layout.
- **Divider drags are local state** until pointer-up, so a drag is one undo step and doesn't re-render history.
- **TipTap sync:** each editor remembers the last HTML it emitted and ignores that echo coming back
  through props; only real external changes (undo, import, template) call `setContent`.
- **`overflow: clip`** on blocks (not `hidden`) so the browser can't scroll a block to follow the
  caret — what you see is exactly what prints. Overflow is flagged instead.
- Stored/imported JSON is validated (`isLayoutNode`) before use.

## Ideas for next steps

- Real PDF generation on a server (Puppeteer/Playwright) for consistent output across browsers
- Accounts + saved CVs (Node.js backend), template gallery
- Images (profile photo), icons, links, per-block borders/radius, Google Fonts
- Drag a block onto another to move it, multi-select, copy/paste blocks
