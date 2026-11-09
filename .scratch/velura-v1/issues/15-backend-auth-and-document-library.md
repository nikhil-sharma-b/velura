# 15: Backend, auth and document library

**What to build:** The artist signs in with a code sent to their email, creates a document at a chosen size or from a preset, sees their documents listed, renames and deletes them, and reopens one to an empty canvas. Signing out from a shared machine leaves nothing accessible.

The document opens empty — pixels are not persisted until ticket 16. This ticket establishes the backend, the schema and identity.

Gated on ticket 07 by judgement rather than technical necessity: the backend does not depend on the engine, but nothing should be built on the architecture until the performance verdict is known.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] Sign in with a one-time code sent by email; no passwords anywhere
- [ ] The session persists across visits, and signing out clears it fully
- [ ] Create a document at a chosen pixel size, or from a preset, up to the maximum canvas size
- [ ] List, rename, duplicate and delete documents
- [ ] The schema carries user plan and storage-quota fields from this first migration, unused for now
- [ ] Backend functions are tested with the platform's own harness, covering schema validity and access control
- [ ] A user can only see and modify their own documents
