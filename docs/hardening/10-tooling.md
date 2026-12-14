# H10: Tooling: git, tests, formatter, CI

**Priority:** High (do first) · **Effort:** S · **Files:** `package.json`, new config files

## Current state
- The project is **not a git repository**.
- There are **no tests** and no test runner.
- There is **no formatter**; the formatting is slightly inconsistent, for example
  `const isFormField =(el` in `App.tsx`.
- oxlint has only two rules enabled.
- There is no CI.

## Plan
1. `git init`, keep the current `.gitignore` (and add `dist-single`), and make a first commit
   "Prototype baseline".
2. **Vitest** (a dev dependency; see question 6 in [questions.md](../questions.md)):
   - `src/lib/tree.test.ts`: splitLeaf, removeNode (parent collapses), swapWithSibling (ratio is
     inverted), setRatio (clamped), unchanged branches keep identity, isLayoutNode.
   - `src/state/history.test.ts`: merging within and after the 1.2 s window, a no-op edit adds no
     history entry, undo then a new edit clears `future`, the 100-entry limit.
   - Load tests for H01 and H04.
3. **Formatter:** Prettier (or oxfmt or Biome) with a config matching the current style: no
   semicolons, single quotes, trailing commas, width about 110.
4. **Lint:** enable the oxlint `correctness` and `suspicious` categories; consider
   `react/exhaustive-deps`.
5. **Scripts:** `"test": "vitest"`, `"check": "tsc -b && oxlint && vitest run"`.
6. **CI:** a GitHub Actions workflow that runs `npm ci && npm run check` on every push and PR.
7. Later: Playwright end-to-end tests for printing one page, split, undo and import/export.

## Acceptance
- `npm run check` passes locally and in CI.
- The tree and history modules have close to 100% test coverage.
