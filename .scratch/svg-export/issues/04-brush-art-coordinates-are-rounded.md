# 04: Brush art coordinates are rounded

**What to build:** A pattern or scatter brush stroke exports its art as filled paths whose points are written at full float precision (`art` in `shape`, `engine/store/export-svg.ts`), for example `M1236.3749958652238 365.239634524073`. In `velura-404-illustration.svg`, after [01](01-erasing-cuts-the-shapes-not-a-mask.md) and [02](02-a-stroke-exports-as-one-outline.md), 422 KB of the 442 KB of path data is the art of 12 pattern-brush strokes (599 paths). Stroke outlines and cut shapes are already written to hundredths of a pixel. Write the art the same way.

**Blocked by:** none

**Category:** bug

**Status:** done

## Agent Brief

**Category:** bug
**Summary:** Round brush art points when writing them, as outlines and cut shapes already are.

**Current behavior:**
- `shape` writes each `brushArtOutlines` outline as `M x y L … Z` with `${p.x} ${p.y}`, so a point is up to about 36 characters.
- The art sits inside `<g transform="matrix(…)">`, so its coordinates are in the object's own space, not document pixels.

**Desired behavior:**
- Art points are written to a fixed precision, with no trailing zeros, so a point takes about 14 characters.
- Points on a straight run are merged, as in `regionPath` (`engine/geom/region.ts`).
- The art renders as now.

**Decisions (triage, 2026-10-17):**
- **Precision under a transform:** the art stays grouped under its `<g transform>`, so it remains one group in an editor. Choose the decimals from `lengthScale(transform)` (`engine/geom/tessellate.ts`) so the rounding error stays under 0.01 document px. An unscaled stroke gets 2 decimals.
- **Simplify:** round, and merge points on a straight run. Do not drop points within a tolerance: the art is the brush's designed motif.
- **Shared formatter:** the art and `regionPath` write numbers through one formatter. `pathData` keeps authored anchors and handles exact, and is unchanged.

**Verified (triage):** `shape` writes `${p.x} ${p.y}` unrounded (`export-svg.ts:98`). In the 404 export a point takes up to 38 characters. Of the 12 pattern strokes, 11 have the identity transform, and one is translated by about 2 px without scaling. Nothing in the codebase rounds brush art output, and no `.out-of-scope/` entry covers it.

**Key interfaces:**
- `shape` in `engine/store/export-svg.ts` (the `outlines && stroke` branch).
- `brushArtOutlines` in `engine/doc/vector-brush.ts`.
- `regionPath` and `tidy` in `engine/geom/region.ts`.

**Acceptance criteria:**
- [x] No coordinate in a pattern or scatter brush's exported art has more decimals than its transform's scale calls for: 2 when unscaled, and more when the stroke is scaled up so the error stays under 0.01 document px.
- [x] The 404 illustration's path data drops from about 442 KB to under 250 KB.
- [x] The 404 illustration renders as the export before this change: rendered in Chromium, under 0.01% of pixels differ by more than 64/255.
- [x] Unit tests in `tests/unit/` for a pattern stroke and a scatter stroke, including one under a scaling transform.
- [x] The existing vector brush tests pass (`tests/unit/vector-brush-*.test.ts`, `tests/browser/vector-brush.spec.ts`).

**Out of scope:**
- How brush art is generated or placed along the stroke.
- Stroke outlines and erasing ([01](01-erasing-cuts-the-shapes-not-a-mask.md), [02](02-a-stroke-exports-as-one-outline.md)).

**Verification (2026-10-17):** On the 404 illustration, path data went from 442,374 to 196,246 bytes. Rendered in Chromium against the export before this change, 0 pixels of 1910x930 differ by more than 64/255 (worst 31). Decimals are `max(2, ceil(log10(50 × stretch)))`, where stretch is the transform's longest axis, not `lengthScale`, which a one-axis stretch would fool. `tidy` keeps a point that doubles back as a spike. Art that rounds to nothing (under 0.01 px) is dropped.
