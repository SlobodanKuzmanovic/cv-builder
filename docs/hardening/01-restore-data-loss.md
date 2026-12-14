# H01: Saved CV lost when restore fails

**Priority:** Critical · **Effort:** S · **Files:** `src/state/useCvDocument.ts`, `src/App.tsx`

## Problem
`loadInitial()` reads `localStorage['cv-builder:document:v1']`:
- If the JSON parses but **fails validation**, it loads the sample template and sets
  `restoreFailed: true` (the user sees a toast).
- If `JSON.parse` **throws** (corrupt data), it loads the template and sets `restoreFailed: false`.
  The user is not told.

In both cases, the autosave effect runs on mount and **writes the template over the saved data after
400 ms**. The user's CV is then gone for good.

This will happen as soon as any new field is added to `BlockStyle`, because older saved documents will
fail `isStyle` (see [H04](04-validation-and-migrations.md)).

> **Status (2026-12-14):** steps 1 and 2 are done (one backup key, `cv-builder:backup`, and corrupt
> JSON now counts as a failed restore). Steps 3 and 4 are still open.

## Fix
1. Before falling back to the template, copy the raw string to a backup key, for example
   `cv-builder:backup:<timestamp>`. Keep the last 3 backups.
2. Treat a JSON parse error as `restoreFailed: true` too.
3. Make the toast say a backup was kept, with an action such as "Download backup", which saves the raw
   text as a file.
4. Better still, run the migration and normalisation step from H04 first, so most old documents load
   instead of failing.

## Acceptance criteria
- Put invalid JSON in localStorage and reload: the template loads, a toast appears, the backup key
  holds the original text, and the original text can be downloaded.
- Put a valid document that is missing a style field: it loads with the default for that field
  (after H04).
- Unit test for `loadInitial` / `parseDocument` with valid, invalid and corrupt input.
