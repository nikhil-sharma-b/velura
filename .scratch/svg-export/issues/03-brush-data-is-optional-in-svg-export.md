# 03: Brush data is optional in SVG export

**What to build:** Every vector brush stroke carries its brush as JSON in a `data-vector-brush` attribute, and a pattern or scatter stroke also its spine in `data-spine` (`shape`, `engine/store/export-svg.ts`). A pattern brush's JSON includes all of its art, repeated on every stroke. In `velura-404-illustration.svg` this is about 7.3 MB of the file's 8.3 MB. Nothing in the app reads it back: the only readers are tests. Illustrator keeps editing data only when "Preserve Illustrator Editing Capabilities" is chosen. Make the brush data an export option, off by default.

**Blocked by:** none

**Category:** enhancement

**Status:** done: branch `fixes/app-fixes`

## Agent Brief

**Category:** enhancement
**Summary:** Add an export option for brush data, off by default, so a plain SVG carries only what draws.

**Current behavior:**
- `data-vector-brush` (and `data-spine` on pattern and scatter strokes) is on every brush stroke's `<g>`, always.
- `SvgExportOptions` is `{ raster: "embed" | "omit" }`.

**Desired behavior:**
- `SvgExportOptions` gains `brushData: boolean`, default `false`.
- Off: no `data-vector-brush` or `data-spine` attributes. A stroke whose `<g>` then has no attributes and one child is written without the `<g>`.
- On: as now.
- The export dialog offers it as a checkbox with plain wording, for example "Keep brush settings (larger file)".

**Open questions for triage:**
- Whether a future SVG import will read this data back. If so, name the option for that ("Keep editable in Velura").
- Whether, when on, a pattern brush's art should be written once in `<defs>` and referenced, rather than repeated on every stroke.

**Key interfaces:**
- `SvgExportOptions` and `shape` in `engine/store/export-svg.ts`.
- `features/studio/components/export-dialog.tsx`.

**Acceptance criteria:**
- [x] The default export has no `data-vector-brush` or `data-spine`.
- [x] With the option on, the output is the same as now.
- [x] The 404 illustration's default export is at most 1.5 MB (with 01 and 02 not yet done). Estimated at 1.0 MB by removing the two attributes from the 8.3 MB export; not re-exported from the app.
- [x] The export dialog's checkbox sets the option, and the choice is remembered as the dialog's other choices are (for the dialog's life, as the raster choice is).
- [x] Tests that read `data-vector-brush` (`tests/unit/vector-brush-*.test.ts`, `tests/browser/vector-brush.spec.ts`) set the option on. A new test checks that the default leaves it out.

**Out of scope:**
- SVG import.
- Raster embedding (`raster`).

## What was done

- `SvgExportOptions.brushData`, default off. Off, a brush stroke is written without `data-vector-brush` or `data-spine`, and without the `<g>` that only carried them.
- The export dialog has a "Keep brush settings (larger file)" checkbox.
- Unit tests that read the data set the option; a new one checks the default leaves it out and the paths are unchanged.
- Fixed on the way, from earlier commits on this branch: browser tests that looked up the vector brush form's sections as regions (now fieldsets, so groups), and tests that expected more than one brush set open at once. A newly made pixel brush set now opens, so the place to drag a brush into is in view.
