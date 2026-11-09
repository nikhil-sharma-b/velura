# 11: Feather, copy to new layer, move selection outline

**What to build:** Feather a selection for soft edges (painting fades at the boundary), copy/paste the selection into a new layer, and move just the selection outline without pixels.

**Blocked by:** 08

**Status:** done

- [x] Feather command blurs the mask by a radius
- [x] Painting at a feathered edge is partially applied
- [x] Copy and paste into new layer preserves position
- [x] Move-outline mode shifts mask only
- [x] Benchmark workload: painting with a large feathered selection
- [x] Facade golden images for feathered stroke and pasted layer
