# F05: Drag and drop to move blocks

**Effort:** M–L · **Depends on:** [H02](../hardening/02-splitview-keys.md) (keys, otherwise moved blocks
show the wrong editor)

## Goal
Drag a block by a handle and drop it on any edge of another block. The dragged block moves there and
the target block splits to make room.

## Tree operation
```ts
moveNode(root, sourceId, targetId, side: 'top' | 'right' | 'bottom' | 'left'): LayoutNode
```
1. Remove `source` (its parent collapses into its sibling), using `removeNode`.
2. In the result, replace `target` with a split:
   - `left` or `right` → direction `row`; `top` or `bottom` → direction `column`.
   - Source goes first for `left` or `top`, second otherwise. Ratio 0.5.
3. Edge cases:
   - `source === target`: nothing happens.
   - The target is inside the source: impossible for leaves, but guard against it if splits become
     draggable.
   - Moving to the sibling's opposite side: it still works, but check that the result is sensible.
4. Must be pure and keep identity, like the other operations. Add an `EditAction` `move` (one undo
   step).

## UI
- A drag handle in the block's quick actions (`.block-actions`), using pointer events (not HTML5
  drag-and-drop, which works badly with contenteditable and with the zoom transform).
- While dragging: a semi-transparent preview following the pointer, and a drop indicator over the
  nearest edge of the block under the pointer (found with `document.elementFromPoint` and
  `data-block-id`).
- Escape cancels.
- Keyboard alternative: a "Move to…" menu (accessibility).

## Files
`lib/tree.ts` (+ tests), `state/history.ts`, `state/useCvDocument.ts`, `state/EditorContext.tsx`,
`BlockView.tsx`, a new `components/DragLayer.tsx`, `styles.css`, `Icon.tsx` (grip icon).

## Later
Multi-select, copy and paste of blocks, duplicating a block.
