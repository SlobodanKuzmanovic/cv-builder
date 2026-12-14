# H05: TipTap echo guard and IME input

**Priority:** Medium · **Effort:** S · **File:** `src/components/BlockEditor.tsx`

## Background
`onUpdate` stores the HTML it sends in `lastEmitted`. The props → editor sync effect skips
`html === lastEmitted`, so the editor's own echoes never call `setContent` with older HTML. Without
this guard, fast typing loses keystrokes.

## Weak spots
1. **Only the latest emission is remembered.** The guard assumes React renders and runs effects after
   each input event, before the next one arrives. React 19 normally does this for discrete events
   such as input. But under concurrent rendering, or with a slow render, a stale echo (HTML from two
   keystrokes ago) would fail the check and **overwrite newer text**.
2. **IME composition** (Chinese, Japanese, Korean, some accented-letter keyboards, Android keyboards):
   calling `setContent` while `editor.view.composing` is true breaks the composition.
3. `setContent` after undo puts the caret at the start or end, not where it was (see
   [H07](07-undo-granularity.md)).

## Fix options
- Keep a small ordered record of HTML values this editor has emitted, or a counter: stamp each
  emission with an increasing number and store the last number the document has acknowledged. Skip
  any prop value that is one of our own emissions.
- In the sync effect, skip, or delay until `compositionend`, while `editor.view.composing` is true.
- Better: change the content contract to a `{ html, source: 'editor' | 'external', revision }` field,
  so the editor only applies `external` changes. This needs a small change to the reducer.

## Acceptance
- Hold a key down (auto-repeat) for 5 seconds in a long block: no characters are lost.
- Test with a Japanese or Serbian Cyrillic keyboard and on Android Chrome: composition works.
- Undo or redo still updates the editor.
