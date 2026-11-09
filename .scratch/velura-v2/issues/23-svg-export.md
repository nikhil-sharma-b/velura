# 23: SVG export

**What to build:** Export the document as SVG via a pure serialiser: groups to named `<g>` with opacity, vector objects to paths/shapes, raster layers embedded as PNG images or omitted per the artist's choice, blend modes to `mix-blend-mode`, masks and clipping to `<mask>`/`<clipPath>`, with warnings for anything approximated.

**Blocked by:** 19

**Status:** done

- [x] SVG format in existing export flow with embed/omit raster option
- [x] Layer structure and names preserved
- [x] Opacity and mappable blend modes carried over
- [x] Masks and clipping exported
- [x] Warnings listed for unrepresentable features
- [x] Serialiser unit tests asserting on output text
- [x] Export facade/spec test producing a valid SVG
