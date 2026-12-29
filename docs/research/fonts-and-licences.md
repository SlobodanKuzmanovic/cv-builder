# Fonts for CV Builder: what we can use, and on what terms

*Research from 2026-12-29. A practical summary, not legal advice. Before launching a paid
product, have the final font list checked against each font's own licence file.*

## How the app uses fonts

What we're allowed to do depends on how a font is used. In this app a font is used in three ways:

1. **Shipped with the app (web font).** We host the font files and the browser downloads them. We
   are *redistributing* the font.
2. **Embedded in the user's PDF.** The browser's print dialog (or a server with Playwright later,
   see [F07](../features/07-server-pdf.md)) puts a subset of the font into each CV.
3. **Possibly installed on a server** that generates PDFs (F07).

A font is only usable if its licence allows all three.

## Bottom line

| Option | Can we use it? | Why |
|---|---|---|
| **SIL Open Font License (OFL 1.1) fonts**, e.g. most Google Fonts | ✅ **Yes, recommended** | Free for commercial use, can be bundled with software, self-hosted and embedded in PDFs. The only restriction is that the font can't be sold *on its own*. |
| **Apache 2.0 fonts** (a few Google Fonts) | ✅ Yes | Permissive; keep the licence and notices. |
| **Ubuntu Font Licence** (only the Ubuntu family) | ⚠️ Possible but avoid | It's a separate licence with its own conditions; not worth it for one family. |
| **Google Fonts loaded from Google's servers** | ❌ Not like that | A German court (LG München I, 3 O 17493/20, 20 Jan 2022) found that loading Google Fonts from Google without consent breaks the GDPR (€100 damages to the visitor). **Download the same fonts and host them ourselves.** |
| **System fonts** (Calibri, Arial, Segoe UI, Georgia…) | ⚠️ Only as a fallback | We can't ship them (they're proprietary), and not every computer has them, so the PDF looks different from machine to machine. That's the current problem with "Gill Sans". |
| **Adobe Fonts** (Creative Cloud) | ❌ No | They can't be self-hosted, server installation isn't allowed, and generating PDFs on demand from templates is a grey area in Adobe's terms. |
| **Commercial foundry fonts** (Helvetica, Futura, Gill Sans…) | 💰 Only with a paid licence | We'd need a web licence plus an app/server licence that covers PDF embedding, usually priced per traffic or per user. Not worth it for the prototype. |

**Recommendation:** use only OFL (or Apache) fonts, downloaded and **self-hosted** from our own
origin.

## What the OFL requires of us

1. **Keep the copyright notice and the licence** with the font files: ship `OFL.txt` next to each
   family (e.g. `public/fonts/inter/OFL.txt`) and keep it in the repo.
2. **Don't sell the fonts on their own.** Bundling them in our app, including a paid app, is
   allowed.
3. **Embedding in PDFs is explicitly allowed**, whole or as a subset, and doesn't change the
   licence of the user's document. A user's CV is theirs.
4. **Reserved Font Names (RFN):** if a font's licence header declares an RFN, a *modified* version
   (and subsetting or converting can count as modifying) may not use that name.
   - **Correction (found when downloading, 2026-12-29):** Google Fonts requires *new* fonts to
     have no RFN, but many older families keep one under agreements with Google. Of our 16 bundled
     families, 8 reserve their names: **Lato, Lora, Merriweather, Playfair Display, PT Sans,
     PT Serif, Raleway, Source Sans 3** (check: `grep -i "with Reserved Font Name"
     public/fonts/*/LICENSE.txt`).
   - We ship the same subsetted files that Google Fonts serves (through Fontsource). Self-hosting
     exactly these files is very common practice, but strictly, a subset is a modified version, and
     the RFN permission was given to Google, not to us. To be fully on the safe side for those 8,
     either ship the authors' **full, unmodified** files (larger, no alphabet splitting), or replace
     them with RFN-free alternatives (Inter, Roboto, Open Sans, Montserrat, Poppins, Lora's
     neighbours EB Garamond and Source Serif 4, etc. have no RFN).
   - For fonts from other sources (e.g. Carlito, which reserves "Carlito"), either use the
     author's official files unchanged or check the licence header first.
5. **Nice to have:** a "Fonts & licences" credits line in the app or README. It isn't required for
   OFL web use, but it's common practice.

## Where to get the files

- **Fontsource** (`@fontsource/<family>` npm packages): ready-made WOFF2 files split by script
  (latin, latin-ext, cyrillic…), with the licence included. This is the easiest path, but **it adds
  a dependency, which needs your OK** (see CLAUDE.md).
- **The google/fonts GitHub repository** or fonts.google.com "Download family": TTF/variable files
  with `OFL.txt`. We'd convert them to WOFF2 ourselves.
- **The author's own repository** (e.g. rsms/inter, adobe-fonts/source-sans): often the newest
  version.

## CV-friendly candidates

All of these are OFL. Serbian needs **Latin Extended** (š č ć ž đ), which all of them have, and,
if you want Cyrillic CVs, **Cyrillic**. Serbian Cyrillic also has its own italic letter shapes
(б г д п т, through the font's `locl` feature with `lang="sr"`), and few fonts support that fully.
The Cyrillic column is from the font's documentation or my own knowledge and is **not yet checked
in the font files**. Check it before committing to a font.

| Family | Style | Cyrillic | Notes |
|---|---|---|---|
| **Inter** | Modern sans | ✅ | Already first in our font list but not loaded. There's an open issue about Serbian-specific Cyrillic forms. |
| **Source Sans 3** | Clean sans | ✅ | Adobe; Source Sans 3 added Greek and Cyrillic. |
| **IBM Plex Sans** | Technical sans | ✅ (some known issues) | Good for developer CVs. |
| **Roboto** | Neutral sans | ✅ | Re-licensed from Apache to OFL. |
| **PT Sans / PT Serif** | Sans + serif pair | ✅ pan-Cyrillic | Made for Cyrillic; good choice for Serbian. |
| **Noto Sans / Noto Serif** | Neutral | ✅ widest coverage | Safest for unusual characters. |
| **Montserrat** | Geometric sans | ✅ | Popular for headings. |
| **Lato** | Humanist sans | ⚠️ Google Fonts version Latin only (Lato 2.0 from the author has Cyrillic) | Could replace our "Humanist" (Gill Sans) stack. |
| **Merriweather** | Readable serif | ✅ | Good for body text. |
| **Lora** | Elegant serif | ✅ | |
| **Source Serif 4** | Classic serif | ✅ | Pairs with Source Sans 3. |
| **EB Garamond** | Traditional serif | ✅ | For an academic look. |
| **JetBrains Mono** | Monospace | ✅ | For our "Monospace" option. |
| **Carlito** | Same letter widths as Calibri | ✅ | Only useful if we ever import Word CVs. It has an RFN: use it unchanged. |

## Suggested next step (feature F02)

1. Choose 6–8 families from the table (e.g. Inter, Source Sans 3, IBM Plex Sans, PT Sans,
   Merriweather, Lora, Source Serif 4, JetBrains Mono).
2. Check Cyrillic and Serbian forms in the actual files.
3. Self-host the WOFF2 files with `@font-face` and `unicode-range` (latin, latin-ext, cyrillic), so
   the browser downloads only the parts the CV needs. Ship `OFL.txt` alongside.
4. Wait for `document.fonts.ready` before printing (the text flow code already re-measures when
   fonts finish loading).
5. Add a "Fonts & licences" credits note.

See [features/02-fonts.md](../features/02-fonts.md) for the implementation plan.

## Sources

- OFL FAQ (embedding, subsetting, selling): [openfontlicense.org: Webfonts and Reserved Font Names](https://openfontlicense.org/webfonts-and-reserved-font-names/),
  [Managing RFNs](https://openfontlicense.org/ofl-reserved-font-names/), [OFL FAQ (mirror)](https://sources.debian.org/src/ttf-sil-charis/4.002-7/OFL-FAQ.txt/),
  [Wikipedia: SIL Open Font License](https://en.wikipedia.org/wiki/SIL_Open_Font_License)
- Google Fonts licences and the no-RFN rule: [google/fonts README (mirror)](https://fuchsia.googlesource.com/third_party/github.com/google/fonts/+show/6a1316a044bd1e568fe98c7e27f974686fded86b/README.md),
  [GF guide: onboarding](https://googlefonts.github.io/gf-guide/onboarding.html), [GF guide: licence file](https://googlefonts.github.io/gf-guide/license-file.html),
  [Ubuntu Font Licence](https://canonical.com/legal/font-licence)
- GDPR ruling: [activeMind: Google Fonts ruling](https://www.activemind.legal/guides/ruling-google-fonts/), [IHK: LG München 3 O 17493/20](https://www.ihk.de/bergische/recht-und-steuern/wettbewerbsrecht/google-fonts-5646176)
- Adobe Fonts terms: [Adobe font licensing FAQ](https://helpx.adobe.com/ee/fonts/web/font-licensing/font-licensing.html), [Adobe Fonts product-specific terms (2024)](https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Adobe-Fonts-Product-Specific-Terms-en_US-20240618.pdf)
- Fontsource: [Fontsource docs](https://fontsource.org/docs/getting-started/introduction)
- Fonts: [Inter](https://rsms.me/inter/), [Inter: Serbian localised Cyrillic request](https://github.com/rsms/inter/issues), [Source Sans 3 news](https://blog.adobe.com/en/publish/2020/11/30/whats-new-in-source-sans-3),
  [PT Fonts](https://en.wikipedia.org/wiki/PT_Fonts), [Roboto](https://en.wikipedia.com/wiki/Roboto), [Carlito](https://github.com/googlefonts/carlito),
  [Lato layout/Cyrillic notes](https://luc.devroye.org/fonts-61248.html), [Cyrillic issues in IBM Plex](https://type.today/en/journal/gfdidones)
