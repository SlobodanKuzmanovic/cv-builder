# F02: Bundled and Google fonts

> Licensing research (what we may use, OFL obligations, GDPR, candidate list):
> [research/fonts-and-licences.md](../research/fonts-and-licences.md).
>
> **Status: done (2026-12-29).** 16 self-hosted OFL families (9 sans-serif, 6 serif, 1 monospace),
> regular / italic / bold / bold italic, in latin, latin-ext and cyrillic parts (Lato and Poppins
> have no Cyrillic). `node scripts/fetch-fonts.mjs` downloads them to `public/fonts/` (with
> licences) and writes `src/fonts.css`. The Inspector groups them by category. Printing waits for
> `document.fonts.ready`. Checked in Chrome: all 64 styles load from our own origin only and are
> embedded as real fonts in the PDF (selectable text).
>
> Open: 8 families reserve their names (see the research doc); Serbian Cyrillic italic shapes
> need `lang="sr"` and font support; `build:single` doesn't include the fonts (they're in
> `public/`), so the single-file demo falls back to system fonts.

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
