# Open questions

Each question says why the answer matters and what I'll assume if there is no answer yet.

## 1. Linter and TypeScript version
The project uses **oxlint** (`.oxlintrc.json`); there is no `eslint.config.js`. TypeScript is `~7.0.2`.
- **Why it matters:** oxlint has only two rules enabled. An ESLint setup with `typescript-eslint`
  would catch more, such as unsafe casts and React hook dependency mistakes.
- **Assumption:** oxlint and TS 7 are deliberate; keep them and maybe enable more oxlint rules.

## 2. Version control
The project folder is not a git repository.
- **Why it matters:** there's no history and no way to review or revert a change.
- **Assumption:** run `git init` and make a first commit before any code changes (see
  [hardening/10-tooling.md](hardening/10-tooling.md)).

## 3. Target browsers for PDF export
- **Why it matters:** print output differs between Chrome, Firefox and Safari: page breaks, fonts and
  whether backgrounds print.
- **Assumption:** Chrome/Edge are the main target; Firefox and Safari should work but are not
  pixel-checked.

## 4. ATS reading order
The text order in the PDF follows the layout tree (left/top branch first). In the sidebar template, an
ATS reads the sidebar (contact, skills) before the profile and experience. Swapping blocks also changes
the order.
- **Why it matters:** some ATS parsers work best with name → contact → profile → experience.
- **Options:** (a) accept the order of the tree, (b) a "reading order" setting per block, (c) reorder
  the DOM for print only.
- **Assumption:** (a) for now; revisit together with server-side PDF.

## 5. Backend stack
The README mentions Node.js.
- **Why it matters:** this decides the shape of server-side PDF (F07) and accounts (F08).
- **Questions:** which framework (Express, Fastify, Hono, Next.js)? Which database (Postgres, SQLite)?
  Which auth (your own, Auth.js, Clerk, Supabase)? Where will it be hosted?
- **Assumption:** none; we need to decide this before F07 and F08.

## 6. Extra development dependencies
- **Why it matters:** testing needs a runner such as **Vitest** (plus maybe Testing Library and
  Playwright for end-to-end tests). Formatting needs **Prettier** (or Biome or oxfmt).
- **Assumption:** "no extra dependencies" applies to *runtime* code only; dev tools are fine. Please
  confirm.

## 7. Hardening before features?
- **Recommendation:** yes, at least H01 to H04 and H10. Several features rely on them:
  - Any new style field (borders, fonts, images) makes old saved documents fail validation, which
    then triggers the data-loss bug in H01.
  - Drag and drop needs the React-key fix in H02.
- **Assumption:** hardening first unless you say otherwise.

## 8. Smaller product questions
- Should the UI be translated (the template mentions Serbian), or stay English-only?
- Mobile support: is editing on a phone a goal, or only viewing?
- Should a CV be able to hold more than one page of content before multi-page support (F06) lands,
  for example by warning instead of clipping?
