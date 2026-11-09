# 02: A stroke exports as one outline

**What to build:** A vector brush stroke's outline is exported as its render mesh: one closed triangle per mesh triangle (`strokeOutline`, `engine/store/export-svg.ts`). `velura-404-illustration.svg` holds 5,133 triangles across 709 paths, where a stroke should be one outline shape. In Figma or Illustrator each stroke is a pile of slivers that cannot be edited as a shape, and hairline seams can show between triangles at some zooms. Illustrator exports an expanded brush stroke as an outline path. Export the union of each stroke's triangles as that stroke's outline.

**Blocked by:** none. Shares the polygon boolean library with [01](01-erasing-cuts-the-shapes-not-a-mask.md); whichever lands first chooses it.

**Category:** bug

**Status:** done

## Agent Brief

**Category:** bug
**Summary:** Write each stroke's outline as the boundary of its mesh, a few rings, not every triangle.

**Current behavior:**
- `strokeOutline` writes `M a L b L c Z` for every non-degenerate triangle, wound so `nonzero` fills them all.
- A single dab is ten triangles; a long stroke is thousands.

**Desired behavior:**
- A stroke's outline is the union of its triangles: its outer boundary, and holes where it crosses itself and leaves one.
- Points on a straight run are merged, so a straight edge is one segment.
- The fill looks the same as now, without seams between triangles.

**Open questions for triage:**
- **Union or boundary walk:** a boolean union of thousands of triangles may be slow. The mesh's boundary edges (edges used by one triangle) can be walked into rings directly, which is linear. That works only if the mesh has no T-junctions or overlaps; a stroke crossing itself overlaps.
- **Simplify:** whether to also reduce points within a tolerance (for example 0.05 document px), and how that affects the outline matching the canvas.
- **Pattern and scatter brushes** are exported as their art (`art` in `shape`), not a mesh, and are unaffected.

**Key interfaces:**
- `strokeOutline(mesh: Mesh)` in `engine/store/export-svg.ts`, and the `Mesh` it receives.

**Acceptance criteria:**
- [x] A straight stroke exports one `M … Z` ring.
- [x] A stroke that loops over itself exports its boundary with the enclosed hole, if the canvas leaves one, and fills as the canvas does.
- [x] The 404 illustration renders the same as now (a measured pixel threshold), and its path data is at least 10× smaller.
- [x] Unit tests in `tests/unit/` for a straight stroke, a curved one, a self-crossing one, and a single dab.
- [x] The existing vector brush export tests pass (`tests/unit/vector-brush-*.test.ts`, `tests/browser/vector-brush.spec.ts`).

**Out of scope:**
- How strokes are meshed for the canvas.
- Erasing ([01](01-erasing-cuts-the-shapes-not-a-mask.md)).

**Verification (2026-10-17):** On the 404 illustration, the stroke outlines' path data went from 508,887 bytes (5,133 triangles) to 20,272 (25x). Path data for the whole file went from 932,642 to 442,374, because 422 KB of it is pattern-brush art, which this ticket leaves alone. Rendered in Chromium against the export from ticket 01, 1 pixel of 1910x930 differs by more than 64/255 (worst 88). Points within 0.05 px of a straight line are dropped. Seams up to 0.02 px between a stroke's pieces are closed.
