# 20: Vector layer sync, versions and rasterise

**What to build:** Vector scene graphs persist through Convex as structured records (chunked if large) via the existing flush path, are included in versions and restore points, and can be rasterised into a paint layer. Raster tiles of vector layers stay a local cache.

**Blocked by:** 19

**Status:** done

- [x] Convex schema for vector scenes with chunking; function tests
- [x] Flush batches scene writes with tile flushes
- [x] Vector layers reload intact on another session
- [x] Versions and restore points include scenes
- [x] Vector tiles never uploaded
- [x] Rasterise command converts to raster layer, one undo step
