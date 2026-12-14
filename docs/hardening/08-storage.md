# H08: localStorage limits and multiple tabs

**Priority:** Medium · **Effort:** S · **Files:** `src/state/useCvDocument.ts`

## Problems
1. **Size:** localStorage holds about 5 MB per site. A text-only CV is a few KB, but photos stored as
   base64 ([F01](../features/01-profile-photo.md)) quickly reach the limit, and then the save fails.
2. **Multiple tabs:** two tabs both autosave to the same key, and the last one to save wins. Edits
   made in the other tab are silently lost.
3. **One document only:** there is nowhere to keep several CVs.
4. Saving `JSON.stringify(..., null, 2)` every 400 ms adds indentation the app doesn't need.

## Fixes
- Add a small storage interface so it can later be replaced by a backend
  ([F08](../features/08-accounts.md)):
  ```ts
  interface DocumentStore {
    load(id: string): Promise<CvDocument | null>
    save(id: string, doc: CvDocument): Promise<void>
    list(): Promise<{ id: string; name: string; updatedAt: number }[]>
  }
  ```
- Store images in **IndexedDB** as Blobs, and reference them from the document by id.
- Listen to the `storage` event. If another tab saved a newer version, show "This CV was changed in
  another tab – reload?" instead of overwriting.
- Use compact JSON when saving to storage, and keep pretty printing for exported files.

## Acceptance
- Open two tabs and edit in both: no silent overwrite, and the user is told.
- Fill storage with a large dummy item: the status shows "Not saved", and nothing crashes.
