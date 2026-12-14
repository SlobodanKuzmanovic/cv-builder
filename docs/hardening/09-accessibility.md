# H09: Accessibility gaps

**Priority:** Medium · **Effort:** S–M · **Files:** `BlockView.tsx`, `FormatToolbar.tsx`, `App.tsx`,
`Inspector.tsx`, `styles.css`

## Already good
- The dividers use `role="separator"` with `aria-valuenow`, can be reached with Tab, and move with the
  arrow keys.
- The toolbar buttons have `aria-label` and `aria-pressed`. The swatches have labels.
- The `:focus-visible` outline is visible.
- Error toasts use `role="alert"`; other toasts use `role="status"`.

## Gaps
1. The block quick-action buttons (split, swap, delete) only have `title`; add `aria-label`.
2. The quick actions only appear when a block is selected and can't be reached from the keyboard.
   Selecting a block means tabbing into its editor.
3. "Text doesn't fit" is only shown visually. Announce it through an `aria-live="polite"` region, or
   give the editor `aria-describedby`.
4. The toolbar has `role="toolbar"` but no roving tabindex (arrow keys between buttons), so Tab goes
   through about 15 buttons one by one.
5. Each block's editor has no accessible name. Add `aria-label="Block 3 of 7"` or use the first
   heading.
6. Escape is handled on `window`. It deselects even when a dropdown is open, which can feel odd.
7. Contrast: `--muted` (#6b7385) on white is about 4.7:1, which passes. Check the disabled state at
   0.35–0.4 opacity.
8. The 12 px divider hit area covers the edges of the neighbouring text, so a click there can grab the
   divider instead.

## Acceptance
- Using only the keyboard, the user can select a block, split it, change its colour, resize it and
  delete it.
- The axe DevTools scan shows no serious issues.
