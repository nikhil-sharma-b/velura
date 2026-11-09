# 19: Vector layer foundation (local)

**What to build:** A new vector layer kind in the layer tree holding a scene graph of objects (geometry, transform, style). Geometry is CPU-tessellated and GPU-rasterised with antialiasing into the layer's float tiles, re-rasterised on edit and on zoom within visible tiles, so compositing, blend modes, masks and clipping work unchanged. Undo via scene command diffs. A rectangle tool makes it demoable. Local only; sync comes in 20.

**Blocked by:** 13

**Status:** done

- [x] Vector layer node kind; add via command
- [x] Scene graph model with add/remove/update/reorder commands and undo diffs (unit tests)
- [x] Tessellation unit tests: coverage and winding for simple shapes
- [x] Rectangle tool draws a filled/stroked rect
- [x] Composites with blend modes, masks, clipping (facade golden images)
- [x] Stays sharp after zoom (facade test)
- [x] Layer thumbnail shows content
- [x] Benchmark workload: re-rasterising a layer with many paths
