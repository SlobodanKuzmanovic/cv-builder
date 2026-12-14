# F03: Borders and corner radius

**Effort:** S · **Depends on:** [H04](../hardening/04-validation-and-migrations.md) (otherwise old saved
CVs fail validation and [H01](../hardening/01-restore-data-loss.md) wipes them)

## Goal
Per-block border (width, colour, which sides) and corner radius. Probably also an outer **margin
(gap)**, so blocks can look like cards with space between them.

## Data model
```ts
interface BlockStyle {
  // ...
  border: { width: number /* mm, or pt */; color: string; sides: { top: boolean; right: boolean; bottom: boolean; left: boolean } }
  radius: number   // mm
  margin: number   // mm, the gap around the block (optional)
}
```
Defaults: width 0, radius 0, margin 0, so existing documents look the same.

## Notes
- Use `box-sizing: border-box`, which is already global, so a border doesn't change the block size.
- With a radius, the background must be clipped: `overflow: clip` already does this, but check with
  `overflow-clip-margin`.
- A margin makes the page background visible between blocks; the page background is white. Maybe
  add a page background setting later (see F06).
- Common CV use: a thin line under a heading block, so make the "bottom only" preset easy.

## Files
`types.ts`, `lib/constants.ts` (DEFAULT_STYLE), `lib/tree.ts` (validation and normalisation),
`BlockView.tsx`, `Inspector.tsx` (a new "Border" section), `styles.css`.

## Acceptance
- Old saved documents load unchanged.
- Borders and radius print the same as on screen.
- Moving a slider in the Inspector is one undo step (this works automatically through the style
  coalesce key).
