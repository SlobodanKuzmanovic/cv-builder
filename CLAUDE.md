# CLAUDE.md — CV Builder

Prototype that should grow into a production app. Users design a CV on one or more A4 pages
(210 × 297 mm, up to `MAX_PAGES` = 20), each split into any number of blocks. Each block has its own TipTap rich text, background, text colour, font,
base size (pt), padding (mm) and vertical alignment. PDF output comes from the browser print dialog with
real, selectable text (important for ATS). No backend: autosave to localStorage, plus JSON import/export.

## Stack and commands

- Vite 8, React 19, TypeScript ~7.0 (strict), TipTap v3, **oxlint** (there is no ESLint config).
- `npm run dev` (http://localhost:5173) · `npm run build` · `npm run build:single` (one self-contained
  `dist-single/index.html` via vite-plugin-singlefile) · `npm run typecheck` (`tsc -b`) · `npm run lint`.
- No tests, no Prettier, no CI. The folder was not a git repository as of 2026-12-14.
- Before finishing a change, run `npm run typecheck && npm run lint`.

## File map

```
src/types.ts               data model (LayoutNode tree, BlockStyle, CvDocument)
src/lib/tree.ts            pure immutable tree ops + validation (isLayoutNode), cloneLayout, firstLeafId
src/lib/pages.ts           page list ops: mapPages, insert/remove/movePage, findLeafInPages, isPageList
src/lib/editorSchema.ts    TipTap EXTENSIONS (shared by all editors) + schema, parse/serialize helpers
src/lib/flow.ts            text flow, pure: getFlowChains, linkFlow/unlinkFlow, joinChunks, caret text offsets
src/lib/flowLayout.ts      text flow, DOM: measureFrame, splitFlow (what fits in each block)
src/state/FlowContext.ts   flow context type + useFlow
src/components/FlowProvider.tsx  reflow after each render, chunk state, caret moves between blocks
src/lib/templates.ts       sidebar sample + blank layouts
src/lib/constants.ts       A4 size, PX_PER_MM, ratio limits, snap points, FONTS, SWATCHES, DEFAULT_STYLE, STORAGE_KEY
src/state/history.ts       undo/redo reducer with coalescing
src/state/useCvDocument.ts document state, autosave, parseDocument/serializeDocument
src/state/EditorContext.tsx context type + useEditorContext (the value is built in App.tsx)
src/App.tsx                wiring: context, global shortcuts, import/export, print, isEmbedded
src/components/            PageCanvas → LayoutNodeView → SplitView | BlockView → BlockEditor;
                           FormatToolbar, Inspector, TopBar, Toast, ColorField, Icon
src/styles.css             all styles, including print CSS
src/fonts.css              GENERATED @font-face rules (by scripts/fetch-fonts.mjs), don't edit
public/fonts/<id>/         self-hosted WOFF2 files + LICENSE.txt per family; LICENSES.md credits
scripts/fetch-fonts.mjs    downloads the bundled fonts (Fontsource) + licences, writes src/fonts.css
```

### Fonts

- 16 bundled OFL families (`FONTS` in constants.ts, `FAMILIES` in the script: keep both in sync).
  Never load fonts from Google's servers (GDPR); never add a font without checking its licence
  (docs/research/fonts-and-licences.md).
- Font keys `sans`, `serif`, `humanist`, `mono` are from v1 and must stay (saved CVs use them);
  they now mean Inter, Merriweather, Lato and JetBrains Mono. New fonts use their Fontsource id.
- Static 400/700 normal/italic files, not variable fonts (reliable PDF embedding). Headings at
  weight 650/750 use the 700 file.
- Printing waits for `document.fonts.ready`; the text flow re-measures on font loads.

## Data model

A list of pages, each holding a binary split tree:

```ts
type LayoutNode =
  | { kind: 'leaf';  id; style: BlockStyle; content: string /* TipTap HTML, '' when empty */ }
  | { kind: 'split'; id; direction: 'row' | 'column'; ratio: number /* 0.05..0.95, first child's share */;
      children: [LayoutNode, LayoutNode] }
interface CvPage { id: string; root: LayoutNode }
interface CvDocument { version: 2; pages: CvPage[]; title?: string }   // localStorage key 'cv-builder:document:v2'
```

- **`title`** (the "Document name" field in the top bar) is kept outside the undo history. App sets
  `document.title` from it, because Chrome uses that as the PDF's Title metadata and as the file name
  the print dialog suggests. It also names the "Save file" download. Imports without a title use the
  file name.

- **History works on `CvPage[]`.** Node ids are unique across the whole document, so tree actions
  carry no page id: `mapPages` runs the tree op on every page and keeps identity for unchanged pages
  (and for the array when nothing changed). Page actions: `addPage`, `removePage` (never the last
  page), `movePage`, `replace`.
- **v1 migration:** `loadInitial` reads the v2 key, falling back to the old v1 key
  (`{ version: 1, root }`), which is never written or deleted. `parseDocument` accepts v2, v1 or a
  bare LayoutNode, and always returns `CvPage[]`. Unreadable saved data is copied to
  `cv-builder:backup` before the template replaces it.
- "Add page with same layout" uses `cloneLayout` (same structure, ratios and styles; new ids;
  empty text). A page whose root is a leaf has one block that can't be swapped or deleted
  (`isPageRoot` in the context).
- Print: each `.page-frame` gets `break-after: page` (except the last), so one page = one A4 sheet.

### Text flow (text continuing on the next page)

- `LeafNode.flowTo` links a block to the block where its overflowing text continues. A chain
  (`getFlowChains`) starts at a block nobody links to. **The head stores the whole text; the
  following blocks keep `content: ''`.** Broken links end the chain; cycles are cut.
- `FlowProvider` (wraps the workspace in App) re-measures after every render (cached per chain by
  text + block sizes + block styles + font loads). Each block gets the part that fits: `splitFlow`
  renders the remaining nodes into a hidden `.ProseMirror.block-prose` element inside the real
  `.block` (so it inherits font and size), and cuts between top-level nodes or between list items.
  A single paragraph is never split. A heading, or a heading plus one short line (the dates), is
  never left at the bottom (`keepWithNext`). Numbered lists continue their numbering (`start`).
- **Splitting is view state, not history.** Editing any part calls `onChunkChange`, which joins the
  parts (`joinChunks` merges a list split across blocks) and dispatches `updateContent(head, full)`,
  so typing in any block of a chain coalesces into one undo step. It also updates that block's part
  immediately, so the `lastEmitted` echo guard still works.
- When a reflow changes the parts of the chain with the caret, the caret is saved as a text offset
  of the whole flow (`textBetween(…, '\n', '\n')` counting) and restored after the editors have
  updated, possibly in another block (`focus(pos)`).
- "Continue on next page" (button on the overflow badge) links to an **empty**, unlinked block in
  the same place on the next page; otherwise it inserts a page with the same layout right after
  (one undo step: `linkFlow` with `newPage`). It never moves existing text. "Stop continuing"
  (Inspector) unlinks.
- **StarterKit's `trailingNode` is disabled.** It appended an empty paragraph after a final list
  or heading, which broke measurement and wrote stray `<p></p>` into the text. Don't re-enable it.
- CSS for `.block-prose` applies to both the editors and the measurer; keep them identical.

### Links

- Toolbar link button / Ctrl+K opens `LinkPopover` (position: fixed, because the toolbar scrolls
  sideways and would clip it). With a selection it links the selection; with the caret inside a link
  it edits or removes the whole link (`extendMarkRange('link')`); with nothing selected it inserts
  new linked text. Only `https?:`, `mailto:` and `tel:` targets are allowed (`normalizeUrl` in
  `lib/links.ts`, which also turns emails/phone numbers into mailto:/tel:). Links stay clickable in
  the printed PDF.
- App's global Escape (deselect) ignores form fields, so Escape in the form just closes it and
  returns the caret to the text.
- Headless tests: focusing an editor from code (`editor.commands.focus()`) doesn't reach the app's
  `onFocus` there, so the toolbar stays disabled. Use real `Input.dispatchMouseEvent` clicks.

- Splitting a leaf replaces it with a split: the original block is `children[0]` and a new empty leaf
  that copies its style is `children[1]`, with ratio 0.5.
- Removing a node collapses its parent split into the sibling. The root can't be removed.
- Swapping reverses the children and sets `ratio = 1 - ratio`, so each block keeps its size on screen.
- DOM order = the tree's depth-first order = the text order in the PDF (this matters for ATS).

## Data flow and invariants (do not break)

```
UI → EditorContext (App) → actions (useCvDocument; makes ids + `at` timestamp) → historyReducer
   → applyEdit → lib/tree.ts → state.present → autosave (400 ms debounce) + render
```

- **Tree ops are pure and immutable, and unchanged branches keep object identity** (`mapNode`
  pattern). Return the same object when nothing changed: the reducer uses `present === state.present`
  to skip creating a history entry.
- **The reducer is pure.** Ids (`createId`) and timestamps are made in `actions` before dispatch,
  never inside the reducer (StrictMode runs reducers twice).
- **One undo timeline for layout + text.** TipTap's `undoRedo` is disabled in `BlockEditor` EXTENSIONS.
  Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y are handled in App.tsx on `window` in the **capture phase** with
  preventDefault (this also blocks the browser's own contenteditable undo). Form fields
  (INPUT/SELECT/TEXTAREA) are skipped.
- **Coalescing:** edits with the same key within 1.2 s of the previous one become one undo step.
  The keys are `content:<id>` and `style:<id>:<sorted patch keys>`; every other edit gets `null` (its
  own step). The window slides, so steady typing stays one step. History is capped at 100 entries.
- **Divider drags** keep the ratio in `SplitView`'s local `dragRatio` state and call `setRatio` once
  on pointer-up, so a drag is one undo step. Snapping can be disabled with Alt. Double-click resets
  to 0.5. The arrow keys step by 1% (5% with Shift).
- **Ratios from pointer positions** use `getBoundingClientRect`, which is measured after the zoom
  transform, so the ratio is correct at any zoom. Keep it that way.
- **BlockEditor `lastEmitted`:** `onUpdate` stores the HTML it sent. The sync effect ignores
  `html === lastEmitted` (its own echo). Only real external changes (undo, import, template, swap) call
  `setContent(html, { emitUpdate: false })`. Without this guard, fast typing loses keystrokes. Never
  sync props → editor without the guard, and never emit updates from programmatic `setContent`.
- **BlockEditor callbacks** go through the `latest` ref, because `useEditor` reads its options only
  once. `EXTENSIONS` is a single module-level array shared by every block.
- **`useOverflow` (BlockView):** one ResizeObserver per block (empty deps); checks are batched with
  requestAnimationFrame; setState runs only when the value changes. An earlier version caused React
  error #185 (maximum update depth) while typing. Keep all three properties.
- **`overflow: clip`, never `hidden`,** on `.block`, `.block__content` and `.split__pane`: the browser
  can't scroll a clipped block to follow the caret, so the screen matches the PDF. Text that doesn't
  fit is flagged with the "Text doesn't fit" badge instead.
- **Focus requests** are `{ id, nonce }`. A new object every time lets the same block be focused again.
  `splitBlock` selects and focuses the new block.
- **Selection** is derived: `selectedId` becomes null when the block is no longer in the tree.
  `activeEditor` is set in the editor's `onFocus`, cleared by `releaseEditor` on unmount, and is not
  cleared on blur (so toolbar clicks keep working; toolbar buttons call preventDefault on mousedown).
- **Print CSS:** `@page { size: A4; margin: 0 }`; `.no-print` hides all app UI; the `.page`
  transform and the `.page-scaler` size are reset; `print-color-adjust: exact` is set on `.page`
  (it is inherited). Anything added for editing only must carry `no-print`. App deselects, then
  waits 50 ms before `window.print()` so the outlines are gone.
- **`isEmbedded`** (`self !== top`): in sandboxed iframes, print and downloads fail silently. The PDF
  button shows a toast instead, and "Save file" copies the JSON to the clipboard.
- **Validate stored or imported JSON** with `parseDocument` / `isLayoutNode` before using it.
  Imports are capped at 5 MB.

## Conventions

- One component per file, PascalCase, named exports (`App` is the only default export). Props types
  are `XProps` interfaces. Hooks are `useX`. Pure logic goes in `lib/`, state in `state/`.
- TypeScript strict, `noUnused*`, `erasableSyntaxOnly` (no enums, namespaces or parameter
  properties), `verbatimModuleSyntax` (use `import type`). **No `any`.** Use discriminated unions
  (`kind` / `type`) and exhaustive switches. Avoid new `as` casts and `!` assertions.
- **No new runtime dependencies without asking.** Icons are inline SVG paths in `Icon.tsx`
  (lucide-style, 24×24, stroke 2); add a key to `PATHS` instead of using an icon library.
- Styling: only global `styles.css`. Design tokens are CSS variables in `:root`. Class names are
  BEM-ish (`block__content`, `split--row`) with `is-*` state classes. Inline styles only for values
  that change per block or per drag. Measure page content in mm and text in pt.
- UI copy is plain, friendly English with British spelling ("colour", "centre", "neighbour").
  Errors appear as toasts.
- Comments explain *why*. Keep the existing explanatory comments when editing.
- Adding a `BlockStyle` field means updating `types.ts`, `DEFAULT_STYLE`, `isStyle` in `tree.ts`,
  `BlockView`, `Inspector`, **and** a migration or defaults step. Otherwise old saved documents fail
  validation (see the known issues).

## Planning docs

`docs/` holds the detailed plan: `docs/README.md` (index and order), `docs/questions.md` (open
decisions), `docs/hardening/NN-*.md` (one file per fix) and `docs/features/NN-*.md` (one file per
feature). Read the relevant file before starting an item, and update it (or the index) when it's done
or a question is answered.

## Known issues and tech debt (found by reading the code, 2026-12-14; not verified by running)

1. **Restore failure (partly fixed):** unreadable data is now copied to `cv-builder:backup` and the
   user is told, but there is no UI to recover it, and no migration or normalisation step yet (H04).
2. **No React keys in `SplitView` children:** after a swap, React reuses the editor instance at each
   position. The caret, typing and toolbar then act on the neighbour, while the selection outline
   and the Inspector still show the original block. Split and remove remount editors.
3. **The whole tree re-renders on each keystroke** (no `React.memo`; the context mixes stable and
   changing values). Each block is a full ProseMirror instance.
4. The `lastEmitted` guard only remembers the *latest* emission (it relies on React rendering after
   each input event). IME composition has not been tested.
5. Validation gaps (the `fontFamily` check now uses `Object.hasOwn`): no range checks on
   ratio, fontSize or padding; no duplicate-id check; `version` is never read; no migrations.
6. Fonts are bundled now, but `build:single` doesn't include them (they're in `public/`). 8 of the
   16 families have Reserved Font Names (see the fonts research doc).
7. localStorage: one document, about 5 MB, no sync between tabs. Unsuitable for base64 images.
8. Undo doesn't restore the caret. Divider arrow keys create one undo step per key press.
9. **No React error boundary:** any error while rendering removes the whole app (white screen).
   Example (fixed 2026-12-29): the toolbar's font-size lookup used `$from.before($from.depth)`,
   which throws for Ctrl+A (AllSelection starts at depth 0). Code that runs in `useEditorState`
   selectors or render must handle every selection type (Text, Node, All) and never throw.

## Roadmap ideas (suggested order)

Multiple pages: done (2026-12-14). Text flowing to the next page: done (2026-12-15). Bundled fonts:
done (2026-12-29). Next: hardening (issues 1, 2, 3, 5 plus migrations) → profile photo → borders/radius → template gallery → drag-and-drop to move blocks →
server-side PDF with Playwright → accounts and saved CVs (the README mentions a Node.js backend).

## Checking changes in a real browser

Chrome is installed (`C:/Program Files/Google/Chrome/Application/chrome.exe`). Start Vite in the
background, launch Chrome headless with `--remote-debugging-port` and a temporary
`--user-data-dir`, and drive it over CDP with Node's built-in WebSocket: seed localStorage, click
buttons, `Input.insertText`, `Page.printToPDF` (then read the PDF to check page count and
backgrounds) and `Page.captureScreenshot`.
