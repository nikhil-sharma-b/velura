# 13: Rasterise Krita's SVG tips

**What to build:** The asset pipeline (01) skips the bundle's 3 SVG tips (`triangle.svg`, `bristles_circle_variable.svg`, `leaves-scattered.svg`). Add `@resvg/resvg-js` as a dev dependency, used only by `tooling/krita-assets.ts`. Render each SVG to a raster no larger than `MAX_TEXTURE_DIMENSION` and convert it through `tipFromImage`. Commit the output with the rest. The app and its bundle are unchanged.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The 3 SVG tips appear in the manifest and in the editor's tip list
- [x] The pipeline stays deterministic (two runs byte-identical)
- [x] Unit test: a small SVG fixture renders to the expected coverage
- [x] Ticket 01's SVG box checked once this lands
