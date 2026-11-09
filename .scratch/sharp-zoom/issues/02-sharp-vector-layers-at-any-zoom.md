# 02: Sharp vector layers at any zoom

**What to build:** Vector layers stay crisp at any zoom, rotation and flip. On screen they are drawn into the target space straight from their cached meshes through the view, never sampled from their tiles. Their tiles remain the document-resolution truth for thumbnails, export, rasterise and sync, and keep re-rasterising on edit as today.

**Blocked by:** 01 — Composite in target space

**Status:** done

- [x] Vector layers composite from geometry in target space, with blend modes, masks, clipping and groups unchanged
- [x] Edge stays within one screen pixel of antialiasing at 4× and 16× zoom, and under rotation/flip (replaces the document-resolution sharpness test)
- [x] Shape drags, node editing and vector transforms preview sharp while in progress
- [x] Thumbnails, SVG export, rasterise and sync behave as before
- [x] Benchmark: navigating a layer with many paths at high zoom, recorded alongside the re-rasterise workload
