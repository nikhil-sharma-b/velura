# 16: Local persistence and tile store

**What to build:** Work survives a reload, a crash and a force-quit — without an account. The artist paints, closes the tab, reopens it, and the work is there. Anonymous documents are real documents, stored locally.

This establishes content-addressed tile storage and the storage interface that the cloud backend later plugs into. It is gated on undo because undo entries and the storage cache share the same content-addressed tiles; building persistence first would mean building that storage twice.

**Blocked by:** 12, 15

**Status:** ready-for-agent

- [ ] Tiles are content-addressed by hash and treated as immutable
- [ ] Tiles serialise losslessly as compressed 16-bit float, tested byte-exact on round-trip
- [ ] A storage interface abstracts the blob backend, with an in-memory implementation for tests
- [ ] Completed strokes write to local storage immediately
- [ ] A document reopens from local storage with all layers and pixels intact
- [ ] Work survives a simulated crash mid-session
- [ ] The local cache is keyed by content hash and never needs invalidation
- [ ] Undo history and the storage cache share tiles rather than duplicating them
