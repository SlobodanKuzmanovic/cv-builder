# F07: Server-side PDF with Playwright

**Effort:** M plus infrastructure · **Depends on:** [F02](02-fonts.md) (bundled fonts), the backend
decision (question 5 in [questions.md](../questions.md))

## Goal
A "Download PDF" button that returns the same PDF on every device, with no print dialog and no
settings for the user to get right. This also fixes the problem that phones can't easily produce a
correct PDF.

## Approach
1. **A read-only render route**, for example `/render` or a separate Vite entry `print.html`:
   - It takes the document JSON (from a POST, or loaded by id after F08).
   - It renders the page(s) with the **same CSS** but **without TipTap**: each leaf's HTML goes in a
     `<div class="block-prose">`. Sanitise the HTML (with DOMPurify, or by running it through the
     TipTap schema on the server) because it is user input.
   - When fonts and images have loaded, it sets `window.__READY__ = true`.
2. **PDF service** (Node + Playwright with headless Chromium):
   ```ts
   await page.goto(renderUrl); await page.waitForFunction(() => window.__READY__)
   const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' }, preferCSSPageSize: true })
   ```
   Set the PDF title and author metadata from the CV name.
3. **Client:** the PDF button POSTs the document and downloads the returned file. Keep browser print
   as an offline fallback.

## Operations
- Chromium is heavy: use one browser and a new context per request, with a request queue and a
  timeout of about 15 s.
- Limit request size and rate. The render page must not load external URLs.
- Hosting: a container (Docker image `mcr.microsoft.com/playwright`) on Fly.io, Render or Cloud Run.

## Files
New `server/` folder (or a separate package), new `src/print/` entry plus `StaticPage` component
(shared with F04), `vite.config.ts` (multi-page build), `App.tsx` / `TopBar.tsx` (button),
`README.md`.

## Bonus
Fixes most of [H06](../hardening/06-print-fidelity.md). Can add PDF/UA tags or an ATS-friendly
reading order later.
