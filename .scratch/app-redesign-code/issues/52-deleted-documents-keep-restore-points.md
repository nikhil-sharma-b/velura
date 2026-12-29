# 52: A deleted document's restore points are kept

**What to build:** Deleting a document drops its restore points too, so orphan collection can reclaim its tiles from R2.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/deleted-documents-keep-restore-points`

`documents.remove` leaves the `versions` rows behind, and each names every tile of the document at that time, so the blobs are never collected. The account's storage figure is unaffected (37 counts tile rows only). Documents deleted before 37 left their `tiles` rows too.

- [x] Deleting a document drops its restore points, in batches small enough to read
- [x] Restore points and tile rows of documents deleted earlier are cleared once
- [x] Tiles another document names are still marked

## Notes

Decided while building it:

- `storage.releaseDocument`, which already dropped a deleted document's tile rows, drops its restore points too, four at a time: each names every tile and may be 1 MiB.
- Earlier deletions are cleared by `storage.clearDeleted`, an internal mutation nothing calls. After `convex/` is pushed, the owner runs `bunx convex run storage:clearDeleted` once (`--prod` for production). It logs each deleted document it finds and releases it five minutes later, so a deletion still being counted off finishes first.
- **`convex/` has to be pushed.** No schema change.
- The blobs go with the nightly sweep, once past its seven-day grace.
- Share links and sync metrics of a deleted document still stay. Neither names a tile, and an orphaned link already answers as unavailable.
- Nothing anyone sees changed, so there are no frames to compare.
