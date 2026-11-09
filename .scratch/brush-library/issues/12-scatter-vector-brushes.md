# 12: Scatter vector brushes

**What to build:** The `scatter` kind. It stores source paths and places instances by arc length with spacing, plus seeded size, rotation and offset jitter, an align-to-path flag, and pressure → size. "Make scatter brush" from selection. Built-ins: Dots, Stars, Confetti, Leaves, Hearts. Add an editor section.

**Blocked by:** 08

**Status:** done; absolute D30 targets tracked in [14](14-d30-performance.md)

- [x] Placement unit tests, deterministic per seed
- [x] Node edits re-place instances with the same seed (copy `i` keeps its jitter, so a longer stroke keeps its earlier copies)
- [x] SVG export as expanded paths in a `<g>`, spine + params in `data-` attributes
- [x] Bench: a 4000 px stroke of each preset tessellates in under 8 ms in `tests/unit/vector-brush-scatter.test.ts`; the absolute target is [14](14-d30-performance.md)
- [x] Browser spec: make a scatter brush from a selection and draw with it
