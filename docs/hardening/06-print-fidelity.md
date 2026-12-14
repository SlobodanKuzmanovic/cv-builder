# H06: Print fidelity and ATS reading order

**Priority:** Medium · **Effort:** S–M · **Files:** `src/styles.css`, `src/lib/constants.ts`, `README.md`

## Problems
1. **Fonts are not bundled.** `Inter` is listed but never loaded. "Gill Sans" is not installed on most
   Windows machines. The same CV therefore prints differently on different computers. Covered by
   [F02](../features/02-fonts.md).
2. **A blank second page** can appear: `.page` is exactly `297mm`, and rounding in some browsers spills
   a pixel onto page 2.
3. **The print dialog depends on the user** (margins, background graphics, paper size). The README
   explains what to choose, but users often get it wrong.
4. **Reading order:** the PDF text order follows the tree (left/top first). See question 4 in
   [questions.md](../questions.md).
5. Firefox and Safari print `print-color-adjust` and `overflow: clip` differently from Chrome; this
   has not been tested.

## Fixes
- In `@media print`: `.page { height: 296.9mm }` or `html, body { height: 297mm; overflow: hidden }`,
  plus `break-after: avoid` / `page-break-after: avoid`.
- Set `document.title` to something like "Firstname Lastname – CV" before `window.print()`. Chrome
  uses it as the default PDF file name.
- Show a short "Print tips" dialog the first time the user exports (paper A4, margins None, background
  graphics on).
- In the long run, server-side PDF ([F07](../features/07-server-pdf.md)) removes most of these
  problems.

## Acceptance
- Chrome, Edge and Firefox: the sample template prints to exactly one page, with backgrounds and
  selectable text.
- Copy all text from the PDF and paste it into a text editor: every block's text is there, in the
  expected order.
