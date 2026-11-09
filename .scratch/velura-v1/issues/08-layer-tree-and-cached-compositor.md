# 08: Layer tree and cached compositor

**What to build:** The artist can paint on more than one layer, and the layers composite in the right order with their own opacity and visibility. Adding layers does not slow the tool down: painting on a document with fifty layers is as responsive as painting on one with two.

This is the widest change in the plan — it replaces the single-layer assumption established in tickets 02 through 06. It is sequenced here deliberately, while the number of call sites is still small and before the UI and backend multiply the blast radius.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] A document holds an ordered tree of layers rather than a single surface
- [ ] Layers composite bottom to top with correct ordering, opacity and visibility
- [ ] Everything below the active layer and everything above it are pre-flattened into caches
- [ ] A frame costs a constant number of texture reads regardless of layer count
- [ ] Caches rebuild on structural change — selection, order, visibility, opacity, blend, clipping — and not when pixels change on the active layer
- [ ] Frame time is measured as flat across two layers and fifty layers
- [ ] All tests from tickets 02 through 06 still pass against the new model
