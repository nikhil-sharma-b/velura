# 11: Pattern (art) vector brushes

**What to build:** The `pattern` kind. It stores source paths plus a spine axis (and optional start/end caps), deformed along the fitted path by skeletal deformation in `stretch` or `repeat` mode, with corner handling. Pressure can scale thickness. "Make pattern brush" turns the selected objects into one. Built-ins: Ribbon, Rope, Vine, Tapered stroke, Arrow. Add an editor section.

**Blocked by:** 08

**Status:** done; absolute D30 targets tracked in [14](14-d30-performance.md)

- [x] Deformation unit tests (bounds, repeat count, caps placed at ends)
- [x] Node edits re-flow the pattern; live drawing stays within D30 (a 4000 px stroke of each preset tessellates in under 8 ms in `tests/unit/vector-brush-pattern.test.ts`; the absolute target is [14](14-d30-performance.md))
- [x] SVG export as expanded paths in a `<g>`, spine + params in `data-` attributes
- [x] Browser spec: make a brush from a selection and draw with it
