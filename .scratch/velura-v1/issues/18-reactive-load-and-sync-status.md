# 18: Reactive load and sync status

**What to build:** Opening a large document, the artist can start work almost immediately — the visible area appears first and the rest fills in. A clear indicator says whether work is saved locally, syncing, or fully synced, so they know when it is safe to close the machine. Opening the same document on a second device warns them rather than letting them silently work against themselves.

**Blocked by:** 17

**Status:** ready-for-agent

- [ ] Tiles load by proximity to the viewport, so the visible region resolves first
- [ ] The canvas is usable before the whole document has loaded
- [ ] A status indicator distinguishes saved-locally, syncing and fully-synced
- [ ] The indicator reflects genuine upload state, not an optimistic guess
- [ ] Opening a document already open elsewhere shows a warning
- [ ] Painting continues through a brief network outage and syncs when it returns
- [ ] Changes made elsewhere are picked up on reopen without a manual refresh
