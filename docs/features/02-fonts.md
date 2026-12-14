# F02: Bundled and Google fonts

**Effort:** S–M · **Depends on:** [H04](../hardening/04-validation-and-migrations.md)

## Goal
More font choices, and **the same rendering on every machine**, which is also a requirement for
server-side PDF ([F07](07-server-pdf.md)).

## Approach
- **Host the fonts ourselves** (woff2 files in `public/fonts/` or imported through Vite) instead of
  linking to the Google Fonts CDN. This works offline and in the single-file build, and avoids GDPR
  problems with sending user IPs to Google.
- Start with about 6–10 open-licence fonts that suit CVs, for example:
  - Inter, Source Sans 3, Lato, Roboto (sans)
  - Merriweather, Lora, EB Garamond (serif)
  - JetBrains Mono (mono)
- Load only the weights that are used: 400, 600 and 700, plus italic 400.
- Include **Latin Extended and Cyrillic** subsets (for Serbian and other languages).
- Wait for `document.fonts.ready` before `window.print()`.

## Changes
- `FontKey` becomes a larger union, or a `string` validated against the font registry.
- `FONTS` gets `{ label, stack, category, files }`.
- `@font-face` rules go in a new `src/fonts.css`, or are generated.
- Inspector: show a preview of each font, grouped by category.
- Optional: a separate heading font (`headingFont`) per block or for the whole document.
- Migration: map the old keys (`sans`, `serif`, `humanist`, `mono`) to the new fonts.

## Files
`types.ts`, `lib/constants.ts`, `lib/tree.ts`, new `src/fonts.css` plus font files, `Inspector.tsx`,
`App.tsx` (wait for fonts before printing), `README.md` (font licences).

## Watch out for
- Size of the single-file build: inlined fonts make `dist-single/index.html` much larger.
- Licences: use OFL or Apache fonts only, and keep the licence files.
