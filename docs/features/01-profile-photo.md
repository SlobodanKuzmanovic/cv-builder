# F01: Profile photo and images

**Effort:** M · **Depends on:** [H04](../hardening/04-validation-and-migrations.md) (migrations),
[H08](../hardening/08-storage.md) (storage)

## Goal
The user can add a photo to the CV, usually a round or square portrait in the header or sidebar, and
crop or position it.

## Recommended approach: a block-level image
Inline TipTap images (`@tiptap/extension-image`) are hard to size and crop inside text blocks. A photo
is a layout element, so make it a property of the block:

```ts
interface BlockStyle {
  // ...
  image?: {
    assetId: string              // key into the image store (IndexedDB), later a server URL
    fit: 'cover' | 'contain'
    position: { x: number; y: number } // 0..1, focal point for object-position
    shape: 'rect' | 'circle'
    size: number                 // mm, or a share of the block
  } | null
}
```

The block then shows the image (as an `<img>`, so it prints reliably) with the text above or below it,
or the image alone.

## Steps
1. Image store: IndexedDB `assets` table holding `{ id, blob, mime, width, height }`. Resize uploads in
   the browser to at most about 800 px with a canvas, saved as JPEG/WebP at quality 0.85, to keep
   files small.
2. Data model plus migration (H04): `image: null` by default.
3. Inspector: "Image" section with upload, remove, fit, shape and a focal-point picker.
4. BlockView: render the `<img>` with `object-fit` and `object-position`; `border-radius: 50%` for a
   circle.
5. Export and import: JSON export must embed images (base64 data URLs) so the file stands on its own;
   import writes them back into IndexedDB.
6. Print: make sure images print (they do; check that the background-graphics setting doesn't affect
   `<img>`).

## Files
`types.ts`, `lib/tree.ts` (validation), `lib/constants.ts`, new `lib/assets.ts`, `useCvDocument.ts`
(export/import), `BlockView.tsx`, `Inspector.tsx`, `styles.css`, `templates.ts` (a template with a
photo).

## Questions
- Should images also be allowed inside text (for example logos next to job titles)? If so, add
  TipTap's Image extension later as a separate feature.
- ATS: images are ignored by parsers, which is fine; never put text into images.
