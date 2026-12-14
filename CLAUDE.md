# CLAUDE.md — CV Builder

Prototype that should grow into a production app. Users design a CV on one A4 page (210 × 297 mm)
split into any number of blocks. Each block has its own TipTap rich text, background, text colour, font,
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
src/lib/tree.ts            pure immutable tree ops + validation (isLayoutNode)
src/lib/templates.ts       sidebar sample + blank layouts
src/lib/constants.ts       A4 size, PX_PER_MM, ratio limits, snap points, FONTS, SWATCHES, DEFAULT_STYLE, STORAGE_KEY
src/state/history.ts       undo/redo reducer with coalescing
src/state/useCvDocument.ts document state, autosave, parseDocument/serializeDocument
src/state/EditorContext.tsx context type + useEditorContext (the value is built in App.tsx)
src/App.tsx                wiring: context, global shortcuts, import/export, print, isEmbedded
src/components/            PageCanvas → LayoutNodeView → SplitView | BlockView → BlockEditor;
                           FormatToolbar, Inspector, TopBar, Toast, ColorField, Icon
src/styles.css             all styles, including print CSS
```

## Data model

A binary split tree:

```ts
type LayoutNode =
  | { kind: 'leaf';  id; style: BlockStyle; content: string /* TipTap HTML, '' when empty */ }
  | { kind: 'split'; id; direction: 'row' | 'column'; ratio: number /* 0.05..0.95, first child's share */;
      children: [LayoutNode, LayoutNode] }
interface CvDocument { version: 1; root: LayoutNode }   // localStorage key 'cv-builder:document:v1'
```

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

1. **Data loss on restore:** when the saved document fails validation (or the JSON is corrupt,
   silently), `loadInitial` loads the template and autosave overwrites the saved data after 400 ms.
2. **No React keys in `SplitView` children:** after a swap, React reuses the editor instance at each
   position. The caret, typing and toolbar then act on the neighbour, while the selection outline
   and the Inspector still show the original block. Split and remove remount editors.
3. **The whole tree re-renders on each keystroke** (no `React.memo`; the context mixes stable and
   changing values). Each block is a full ProseMirror instance.
4. The `lastEmitted` guard only remembers the *latest* emission (it relies on React rendering after
   each input event). IME composition has not been tested.
5. Validation gaps: `fontFamily in FONTS` also accepts prototype keys; no range checks on
   ratio, fontSize or padding; no duplicate-id check; `version` is never read; no migrations.
6. Fonts are not bundled (Inter is not loaded), so the PDF differs between machines. A page exactly
   297 mm tall may spill onto a blank second page.
7. localStorage: one document, about 5 MB, no sync between tabs. Unsuitable for base64 images.
8. Undo doesn't restore the caret. Divider arrow keys create one undo step per key press.

## Roadmap ideas (suggested order)

Hardening (issues 1, 2, 3, 5 plus migrations) → profile photo → bundled fonts → borders/radius
→ template gallery → drag-and-drop to move blocks → multiple pages (CvDocument v2) → server-side
PDF with Playwright → accounts and saved CVs (the README mentions a Node.js backend).
