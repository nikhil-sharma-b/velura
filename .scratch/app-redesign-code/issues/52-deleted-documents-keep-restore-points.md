# 52: A deleted document's restore points are kept

**What to build:** Deleting a document drops its restore points too, so orphan collection can reclaim its tiles from R2.

**Blocked by:** none

**Status:** ready-for-agent

`documents.remove` leaves the `versions` rows behind, and each names every tile of the document at that time, so the blobs are never collected. The account's storage figure is unaffected (37 counts tile rows only). Documents deleted before 37 left their `tiles` rows too.

- [ ] Deleting a document drops its restore points, in batches small enough to read
- [ ] Restore points and tile rows of documents deleted earlier are cleared once
- [ ] Tiles another document names are still marked
