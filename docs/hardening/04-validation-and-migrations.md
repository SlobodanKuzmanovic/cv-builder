# H04: Validation gaps and migrations

**Priority:** High · **Effort:** S–M · **Files:** `src/lib/tree.ts`, `src/state/useCvDocument.ts`,
`src/types.ts`, `src/lib/constants.ts`

## Problems
1. `v.fontFamily in FONTS` also accepts names inherited from `Object.prototype`, such as `"toString"`
   or `"constructor"`. `FONTS[key].stack` is then `undefined`.
2. Numbers are not range-checked:
   - `ratio`: it should be clamped to 0.05–0.95, and imports can bring 0, -3 or 7.
   - `fontSize` and `padding`: negative, NaN or very large values are accepted.
3. Colours are not checked. `<input type="color">` only accepts `#rrggbb`, so values like `red` or
   `rgb(...)` show up as black in the picker.
4. **Duplicate ids** are not detected. `mapNode` and `findNode` stop at the first match, so editing
   or removing hits the wrong node.
5. `version` is never read, and there is **no migration step**. Any new `BlockStyle` field makes every
   older saved document fail `isStyle`, which triggers [H01](01-restore-data-loss.md).

## Fix
Introduce **validate → migrate → normalise**:

```ts
// src/lib/document.ts (new) or extend tree.ts
export function loadDocument(raw: unknown): { root: LayoutNode; warnings: string[] } | null
```

1. **Shape check:** keep it strict about types (strings, numbers, `kind`), as now.
2. **Migrate by version:** `migrations[1] = (doc) => doc`, and add `2`, `3` and so on later.
3. **Normalise:**
   - Fill missing style fields from `DEFAULT_STYLE`.
   - Clamp `ratio`, `fontSize` and `padding`.
   - Map unknown fonts to `sans`, using `Object.hasOwn(FONTS, key)`.
   - Replace invalid colours with the defaults.
   - Give duplicated nodes new ids.
4. Return warnings ("2 values were adjusted"), and show them in a toast.

Make `isStyle` lenient (types only) and let normalisation do the rest. Then adding a field is easy:
add it to `DEFAULT_STYLE`, and old documents get the default automatically.

## Tests (Vitest)
- `fontFamily: "toString"` → `sans`
- `ratio: 7` → `0.95`
- a document whose leaves are missing `verticalAlign` → `start`
- duplicate ids → all ids are unique after loading
- nesting deeper than 64 levels → rejected
