# CV Builder: review notes and plan

These notes come from a read-through of the code on 2026-12-14. The problems were found **by reading
the code, not by running it**, so check each one in the browser before fixing it.

## Contents

### [Open questions](questions.md)
Decisions to settle before or during the work.

### Research
- [Fonts and licences](research/fonts-and-licences.md): which fonts we may use, on what terms (2026-12-29)

### Hardening: fix these first
| # | Topic | Priority | Effort |
|---|---|---|---|
| 01 | [Saved CV lost when restore fails](hardening/01-restore-data-loss.md) (backup part done) | Critical | S |
| 02 | [Missing React keys in SplitView (swap bug)](hardening/02-splitview-keys.md) | High | S |
| 03 | [Whole page re-renders on every keystroke](hardening/03-render-performance.md) | High | S–M |
| 04 | [Validation gaps and migrations](hardening/04-validation-and-migrations.md) | High | S–M |
| 05 | [TipTap echo guard and IME input](hardening/05-echo-guard-ime.md) | Medium | S |
| 06 | [Print fidelity and ATS reading order](hardening/06-print-fidelity.md) | Medium | S–M |
| 07 | [Undo granularity and caret position](hardening/07-undo-granularity.md) | Medium | S–M |
| 08 | [localStorage limits and multiple tabs](hardening/08-storage.md) | Medium | S |
| 09 | [Accessibility gaps](hardening/09-accessibility.md) | Medium | S–M |
| 10 | [Tooling: git, tests, formatter, CI](hardening/10-tooling.md) | High | S |

### Features, in suggested order
| # | Feature | Effort | Depends on |
|---|---|---|---|
| 01 | [Profile photo and images](features/01-profile-photo.md) | M | H04, H08 |
| 02 | [Bundled and Google fonts](features/02-fonts.md) ✅ done 2026-12-29 | S–M | H04 |
| 03 | [Borders and corner radius](features/03-borders-radius.md) | S | H04 |
| 04 | [Template gallery](features/04-template-gallery.md) | S–M | — |
| 05 | [Drag and drop to move blocks](features/05-drag-and-drop.md) | M–L | H02 |
| 06 | [Multiple pages](features/06-multiple-pages.md) ✅ done 2026-12-14 | L | — |
| 07 | [Server-side PDF with Playwright](features/07-server-pdf.md) | M + infra | F02 |
| 08 | [Accounts and saved CVs](features/08-accounts.md) | L | H08 |

Effort: **S** about a day or less · **M** a few days · **L** a week or more.
In the "Depends on" column, H = hardening item and F = feature, by number.

## Suggested order

1. Tooling (H10), so changes are versioned and the core logic can be tested.
2. Hardening items H01 → H04, then H05 to H09 as time allows.
3. Features F01 to F08 in the order above.
