# 10: Magic wand

**What to build:** Click to select contiguous similar colour with adjustable tolerance, sampling the active layer or the composite; combines with existing selections.

**Blocked by:** 09

**Status:** done

- [x] Flood-fill rule is a pure function with unit tests (tolerance, contiguity, alpha)
- [x] Tolerance control in tool options
- [x] Sample source: active layer or composite
- [x] Works with add/subtract/intersect
- [x] Facade test on a fixture with flat colour regions

**Note:** Each click reads the whole document back from the GPU (the active layer's tiles or a full composite capture). That's within D30 (one explicit async read per click, never per frame), but on very large canvases, such as 8192², a wand click will be noticeably slow. If that becomes a problem, a follow-up could read only the tiles the fill reaches.
