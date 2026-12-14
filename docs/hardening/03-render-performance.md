# H03: Whole page re-renders on every keystroke

**Priority:** High · **Effort:** S–M · **Files:** `src/App.tsx`, `src/state/EditorContext.tsx`,
`src/components/LayoutNodeView.tsx`, `SplitView.tsx`, `BlockView.tsx`, `BlockEditor.tsx`

## Problem
Each keystroke dispatches `updateContent`, so `root` changes and `App` re-renders:
`PageCanvas → LayoutNodeView → every SplitView, BlockView and BlockEditor`. Nothing is memoised.

The tree operations already keep unchanged branches **identical**, but nothing takes advantage of that.

The context value also mixes things that rarely change (`actions`, `requestFocus`) with things that
change often (`selectedId`, `focusRequest`). Every consumer re-renders when any of them changes.

Each block is also a full ProseMirror editor, which costs memory. With about 30 or more blocks, typing
may become slow.

## Fix
1. Wrap `LayoutNodeView`, `SplitView` and `BlockView` in `React.memo`. With the identity rule, only
   the path from the root to the edited block re-renders.
2. Split the context:
   - `EditorActionsContext`, which never changes: `actions`, `select`, `requestFocus`,
     `setActiveEditor`, `releaseEditor`, `splitBlock`, `removeBlock`.
   - Selection state, read through a selector (for example a small store with
     `useSyncExternalStore`), so each block only re-renders when *its own* selected or focus state
     changes.
3. Pass `isSelected` and `shouldFocus` as props, or derive them per block.
4. Later, consider creating editors lazily: show static HTML until a block is clicked, then mount
   TipTap. This is a bigger change.

## Measuring
- React DevTools Profiler: type in one block of the sample template and count the components that
  render.
- Target: one keystroke renders App, the path of SplitViews to the block, and that one block only.
- Stress test: a document with 50 blocks; typing should stay smooth (< 16 ms per keystroke).
