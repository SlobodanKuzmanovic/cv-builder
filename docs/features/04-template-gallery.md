# F04: Template gallery

**Effort:** S–M · **Depends on:** nothing (it's better after F01–F03, so templates can use photos,
fonts and borders)

## Goal
Replace the single "Template" button with a gallery of 5–8 layouts, each with a thumbnail, a name and
a short description.

## Approach
- `templates.ts` becomes a registry:
  ```ts
  interface TemplateDef { id: string; name: string; description: string; create: () => LayoutNode }
  export const TEMPLATES: TemplateDef[]
  ```
- Thumbnails: render the real layout at a small scale in a read-only view (no TipTap; just
  `dangerouslySetInnerHTML` with HTML from our own templates, or a simple read-only renderer).
  The thumbnails then always match the templates.
- Gallery: a modal dialog (`<dialog>`, focus trapped, Escape closes it) opened from the TopBar.
- Optional "Keep my text" option: apply only the layout and styles of a template and move the
  existing content into blocks with similar headings. This is much harder (M–L); leave it for later.
- Loading a template still goes through `replaceDocument`, so the "Undo" toast keeps working.

## Template ideas
Classic one-column · left sidebar (current) · right sidebar · two-column header band · minimalist
serif · modern with photo · compact for technical CVs.

## Files
`lib/templates.ts`, new `components/TemplateGallery.tsx`, a new read-only `components/StaticPage.tsx`
(also useful for F07), `TopBar.tsx`, `App.tsx`, `styles.css`.
