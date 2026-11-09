# 17: Cloud sync

**What to build:** The artist paints on one machine, closes it, opens the app on another, and the work is there with every layer intact. Syncing happens in the background and never stutters a stroke.

**Blocked by:** 16

**Status:** ready-for-agent

- [ ] Changed tiles upload to the blob backend and the index updates
- [ ] Uploads coalesce on idle, tab-hide, page-unload and explicit save, rather than per stroke
- [ ] Before uploading, the client asks which hashes the server lacks; unchanged and duplicate tiles cost nothing
- [ ] Upload URLs are minted in one batch per flush, and index rows update in one call per flush
- [ ] Uploads are idempotent and safe to retry
- [ ] Syncing runs off the interactive path and does not affect frame timing
- [ ] A document painted in one session opens complete in a separate session with a cleared local cache
- [ ] Write operations per painting session are measured and recorded, since this is the binding cost constraint
