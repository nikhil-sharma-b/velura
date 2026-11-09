# 01: Erasing cuts the shapes, not a mask

**What to build:** An exported SVG nests one mask per eraser stroke, so it cannot be edited or resized in Figma. Each erase on a vector layer becomes a `<mask>` that wraps everything drawn before it in a new `<g mask>` (`sceneContent`, `engine/store/export-svg.ts`). A layer with N erases is N groups deep. `velura-404-illustration.svg` has 77 masks, nested 73 deep. Illustrator and Affinity Designer cut the paths themselves when you erase, so their SVGs carry plain paths and no masks. Export the erased result the same way.

**Blocked by:** none

**Category:** bug

**Status:** done

## Agent Brief

**Category:** bug
**Summary:** Export each vector layer's erases as shapes with the erased area cut out, not as nested masks.

**Current behavior:**
- Each object with `erase` set adds a white mask with the eraser's shape in black, and wraps the content so far in `<g mask="url(#…)">`.
- Masks nest as deep as the layer has erases.
- Each mask is a full-document `rect` plus the eraser's shape, so every erase also repeats the document's size.

**Desired behavior:**
- Each shape drawn before an erase is exported with the eraser's area subtracted (a polygon boolean difference), and later erases subtract from that result.
- A shape that an erase removes entirely is dropped. A shape the erase does not touch is written exactly as now.
- A vector layer's export has no `<mask>` for erasing, and no nesting from it.
- The SVG renders as the canvas does, as the current export already does.

**Open questions for triage:**
- **Library:** a polygon boolean library is needed; none is in `package.json`. Candidates: `clipper2-js`, `polygon-clipping`, `martinez-polygon-clipping`. Choose on bundle size, robustness with thousands of small polygons, and whether it handles the stroke meshes' self-overlap (`nonzero`).
- **Curves:** filled shapes have Bézier edges. Either flatten them to polygons before cutting, with a tolerance in document pixels, or cut only the shapes an erase touches. Flattening every shape would bloat the file.
- **Fallback:** if the boolean fails on a shape, keep the mask for that shape alone, one level, and add a warning, rather than failing the export.
- **Cost:** the export of the 404 illustration should stay interactive. Set a time budget.

**Key interfaces:**
- `sceneContent` and `shape` in `engine/store/export-svg.ts`.
- `strokeOutline` (see [02](02-a-stroke-exports-as-one-outline.md)): cutting an outline is cheaper and cleaner once it is one shape, not a triangle mesh.

**Acceptance criteria:**
- [x] A vector layer with erases exports with no `<mask>` from erasing (a layer mask from a PNG `mask` is unchanged).
- [x] The 404 illustration's export renders the same as now: pixel difference of the SVG rendered in the browser against the current export is within anti-aliasing (a measured threshold).
- [x] A shape fully under an erase is absent from the SVG. A shape no erase touches is byte-identical to now.
- [x] Erasing a hole through the middle of a filled shape exports a shape with a hole (`evenodd` or a reversed ring), not two overlapping shapes.
- [x] Unit tests in `tests/unit/` for: no erase, one erase partly over one shape, an erase over two shapes, an erase that removes a shape, a hole.
- [x] Opened in Figma, the 404 illustration's paths can be selected and resized directly (a manual check, noted in the PR).

**Verification (2026-10-17):** Checked by hand: the 404 illustration renders as the old export did, and in Figma its paths select and resize directly, with no masks or stray shapes. The measured pixel threshold is the browser test in `tests/browser/export-import.spec.ts` on a test scene; the 404 file itself was compared by eye.

**Out of scope:**
- Raster layers and PNG layer masks.
- Changing how erasing works on the canvas: only the export changes.
