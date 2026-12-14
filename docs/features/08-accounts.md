# F08: Accounts and saved CVs

**Effort:** L · **Depends on:** [H08](../hardening/08-storage.md) (storage interface), the backend decision
(question 5 in [questions.md](../questions.md))

## Goal
Users sign in, keep several CVs in the cloud, and open them from any device.

## Scope (first version)
- Sign up and sign in: email magic link or OAuth (Google, LinkedIn). Prefer a ready-made provider over
  writing our own.
- "My CVs" list: create, rename, duplicate, delete, last-edited time, thumbnail (from F04's
  `StaticPage`).
- Save automatically to the server using a `RemoteDocumentStore` that implements the H08 interface;
  localStorage stays as an offline cache and for anonymous use.
- Conflicts: send `updatedAt` / `revision` with each save; the server rejects stale writes, and the
  client asks the user which version to keep.
- Images (F01) are uploaded to object storage (S3 or R2); the document stores their URLs.
- When an anonymous user signs up, import their local CV.

## Backend sketch
- Tables: `users`, `documents (id, user_id, name, data jsonb, revision, updated_at)`, `assets`.
- API:
  - `GET /documents`
  - `GET/PUT/DELETE /documents/:id`
  - `POST /documents/:id/duplicate`
  - `POST /assets`
  - `POST /pdf` (F07)
- Validate documents on the server with the same validation and migration code as the client (H04),
  shared in a package.

## Privacy and legal
CVs contain personal data, so GDPR applies: a privacy policy, data export and account deletion, an EU
hosting option, and encryption at rest.

## Files
New `server/`, new `src/api/`, `state/useCvDocument.ts` (store interface), new
`components/DocumentList.tsx` and auth components, `TopBar.tsx` (account menu), `App.tsx` (routing,
probably with a small router), `CLAUDE.md`.
