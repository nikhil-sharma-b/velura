# 06: Clear layer

**What to build:** A Clear command empties the active raster layer's pixels while keeping the layer, its name, blend mode, mask and stack position. One undo step.

**Blocked by:** 01

**Status:** done

- [x] Clear engine command empties active layer tiles
- [x] Layer properties unchanged
- [x] Undo restores contents; redo clears again
- [x] Available in palette and bindable
- [x] Facade test with pixel readback before/after/undo
