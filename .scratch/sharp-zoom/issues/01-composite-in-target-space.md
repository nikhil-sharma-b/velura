# 01: Composite in target space

**What to build:** The canvas is composited at the screen's resolution through the view, rather than flattened at document resolution and magnified by the present pass. The compositor takes a composite space (a document-to-target matrix and a target size): the screen uses the view at viewport size; export and thumbnails use the identity at document size. Raster layers, masks, the active layer and the stroke in flight are sampled through that matrix when composited. Caches, stages, group caches and clip coverage live in target space and rebuild when the view changes as well as when the structure does. The present pass becomes a copy of the screen composite plus the display transform. Nothing looks different to the artist yet — that is the test of the refactor.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Compositor takes a composite space; screen and export/thumbnail paths share one code path
- [x] Existing golden images and browser specs pass unchanged at the identity view
- [x] New checks: blend modes, masks, clipping and groups composite identically at zoom, rotation and flip (compared against the document-space composite sampled through the view)
- [x] Stroke in flight, selection ants and filters preview correctly at non-identity views
- [x] Benchmark workload for navigation (pan/zoom with a deep layer stack at viewport size), recorded against the D30 budget
- [x] Design docs (D28 present-pass note, PRD-v2 rendering section) updated to describe target-space compositing
