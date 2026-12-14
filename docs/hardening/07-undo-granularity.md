# H07: Undo granularity and caret position

**Priority:** Medium · **Effort:** S–M · **Files:** `src/state/history.ts`, `src/components/BlockEditor.tsx`,
`src/components/SplitView.tsx`

## Problems
1. **Undo steps that are too large.** `COALESCE_WINDOW_MS = 1200` is measured from the *previous*
   edit, so the window slides. If someone types a whole paragraph without stopping for 1.2 s, one
   Ctrl+Z deletes all of it.
2. **The caret is not restored.** After undo, `setContent` replaces the document, and the caret jumps
   to the start or end instead of where the change was.
3. **Divider arrow keys**: each key press is its own undo step (`setRatio` has no coalesce key).
   Ten presses mean ten Ctrl+Z.

## Fixes
1. Also end a step when:
   - the first edit in the current step is more than ~5 s old (a maximum step length),
   - a word boundary is crossed (space or Enter after letters), which is how most editors behave,
   - the caret jumps somewhere else in the block.
2. Store the caret position (`editor.state.selection.toJSON()` or `{ from, to }`) with each history
   entry, per block. After `setContent` on undo or redo, restore it, clamped to the document size.
3. Give keyboard divider moves the coalesce key `ratio:<splitId>`.

## Tests
- Reducer tests: two edits 500 ms apart merge; edits 1.3 s apart don't; a run longer than 5 s splits
  into separate steps.
- Manual: type "hello world", press Ctrl+Z, and only "world" is removed (with word boundaries).
