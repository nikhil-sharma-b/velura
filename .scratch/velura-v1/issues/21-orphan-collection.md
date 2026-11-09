# 21: Orphan collection

**What to build:** Storage does not fill up with abandoned data. Because every edit writes a new immutable tile, the previous one is orphaned; a scheduled sweep reclaims what nothing references any more.

This permanently deletes user data, so the tests matter more than the feature. A referenced tile or one still being uploaded must never be collected.

**Blocked by:** 20

**Status:** ready-for-agent

- [ ] A scheduled sweep marks all tiles referenced by live documents and retained restore points
- [ ] Unreferenced blobs older than a grace window are deleted; newer ones are left alone
- [ ] The grace window is proven to protect a blob whose upload is still in flight
- [ ] A tile referenced only by a restore point is proven to survive
- [ ] A tile shared between a document and a restore point is proven to survive
- [ ] The sweep is idempotent and safe to interrupt part-way
- [ ] Reclaimed volume is reported so storage growth can be observed
