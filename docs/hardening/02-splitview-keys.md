# H02: Missing React keys in SplitView (swap bug)

**Priority:** High · **Effort:** S · **Files:** `src/components/SplitView.tsx`, `src/components/LayoutNodeView.tsx`

## Problem
`SplitView` renders its two children **by position**, without `key`s. When the user swaps two blocks,
React keeps the component at each position and only passes it the other node:

- The `BlockEditor` (TipTap instance) at position 0 now shows block B. Its `html` prop changed, so it
  calls `setContent`.
- If the caret was in block A at position 0, **it stays in that editor, which now edits block B**.
- The selection outline and the Inspector still show block A (now at position 1). The toolbar's
  `activeEditor` is the editor that now edits B.

Result: the user may type into, or format, the wrong block. This was found by reading the code;
reproduce it before fixing.

Related: when splitting or removing, the component type at a position changes (BlockView ↔ SplitView),
so editors unmount and mount again. That is expected, but it costs time and loses IME or composition
state.

## Fix
- Give each child a key: `<LayoutNodeView key={child.id} node={child} />` inside each pane, or key the
  pane wrapper elements. React then moves the existing editor with its block.
- Check that after a swap the caret stays in the same block, now in its new position.

## Reproduce / acceptance
1. Select a block, click inside its text, and click **Swap with neighbour** (the quick action on the
   block).
2. Type: the text must appear in the block that is outlined.
3. Also test the Inspector's Swap button, then bold some text with the toolbar: the right block must
   change.
