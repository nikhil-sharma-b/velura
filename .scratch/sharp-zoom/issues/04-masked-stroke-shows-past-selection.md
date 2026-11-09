# 04: Screen disagrees with export after painting a mask inside a selection

**What's wrong:** Paint a layer's mask with a brush larger than the selection, then deselect. Export is right: the mask is hidden only inside the selection, with a hard edge. The screen is wrong, even at 100% zoom:
- While the mask is still the paint target, the whole canvas shows white.
- After switching back to the layer, a dark band (36,37,38) covers the part of the brush that went past the selection. It looks like the stroke buffer is still drawn after pen-up, without the selection clip.

This was already happening at c154823, before sharp-zoom 01.

**Repro (harness):** a raster layer red edge to edge (200×120). `addMask`, `selectMask`, select rect 0,0 100×120, brush radius 60, drag across x 5→95 at y 20/60/100, `deselect`. Compare `readPixels` against a screenshot of the canvas.

**Status:** done. The reported mismatch wasn't a bug; the ordering race it exposed is fixed.

**Finding:** the screen and the export agree once the stroke has landed. The test dispatched `deselect` before the pen-up stroke was committed, so the rest of that stroke went down unclipped, in the screen and the export alike. The earlier "mismatch" came from reading the screen and the export at different moments during that race. What's left is a narrower ordering question: should a `deselect` sent while a lifted stroke is still landing apply after that stroke? Fixed: a lifted stroke now lands before any command or pen-down that follows it.

- [x] Screen matches export after painting a mask inside a selection, in mask mode and in layer mode
- [x] Regression browser test (paint-in-selection.spec.ts: deselect in the pen-up task)
- [x] Then add the mask tests to raster-magnification.spec.ts (both modes at 4×), which 03 left out
