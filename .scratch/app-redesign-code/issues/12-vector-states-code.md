# 12: Vector tool states code changes from the design

**What to build:** The code changes app redesign 24's design needs.

**Blocked by:** app redesign 24 (design), 30 (vector bar and style panel)

**Status:** done: branch `app-redesign-code/vector-states`

- [x] The vector bar is Tab stops for the tools (one stop, ← → move, Enter or Space picks), then Fill, Outline, Width and each tool option; the foundations ring (2 px vermilion, 2 px gap) shows on keyboard focus; tooltips show on focus as on hover
- [x] The style panel tabs through the Fill colour and switch, the Outline colour and switch, Opacity, Line ends (one stop), Corners (one stop), then each action; ← → pick within Line ends and Corners
- [x] Ellipse while drawing shows the size pill by the cursor, as the rectangle (today no readout)
- [x] Line while drawing: a 6 px paper square at the start and a pill with length and angle ("399 px · 24°"); the bar tip reads ⌥ No snapping (⌥ in a small keycap)
- [x] Polygon while drawing: corners as 6 px paper squares, the last ink; the placed sides drawn; a 2/4 ink dash at 60% to the pointer; the fill of the shape ↵ would close (today the preview counts the pointer as a corner); a Sides readout in the bar after Width and the tip ↵ Close (↵ in a small keycap), in place of today's hint line
- [x] Node type field in the bar opens a menu (Cusp ⇧C, Smooth ⇧S, Symmetric ⇧Y, Auto ⇧A; current Medium on ink 4%, hover ink 6%; ↑ ↓ Enter pick, Esc closes) that sets every selected node (today only keys and Ctrl-click change type)
- [x] With several nodes selected the field reads "Mixed" in ink-2 when their types differ; the tip shortens today's "N of M nodes selected" to "N of M nodes"
- [x] Join in the bar is enabled exactly when the engine allows it (two open ends, or one or two whole open paths) with the tooltip "Join curves ⇧J", and dims at 35% otherwise; Join with a segment stays in the style panel and on ⌥J
- [x] A fill or outline that is off keeps its swatch, with the kept colour at 35%, in the panel and on the bar chip (today a slash and "None"); with the outline off, Line ends and Corners stay disabled (as today) and the bar's Width is disabled too, all at 35%
- [x] With several objects selected, values that differ show as Mixed: a swatch with a dash (paper-raised, ink 24% ring, 8 px ink-2 dash), "Mixed" in ink-2 for Opacity and Width, the opacity slider with no thumb, Line ends or Corners with nothing picked; a change sets every selected object (today the bottom object's style stands for all; `engine/doc/vector-objects.ts` needs a per-field "mixed" read)
- [x] An empty vector layer: the bar's tip reads "Empty layer", then U Draw (U in a small keycap), until the layer has an object

## Notes

- Ticked items were built with 30, which has the notes on them.
- Join in the bar is dimmer than the engine: with a node picked that is not an end it is off, as 8d and 24g draw it, where the engine would close or join the whole path.
- The "Empty layer" tip is there with Object selection, or with a tool that is not a vector one, in the hand. A shape tool keeps its own tip, as the artist is about to draw.
- `drawn-shape.tsx` (was `draw-box.tsx`) is what the painting shows of a shape being drawn besides the shape: the dashed box, the line's start and pill, the polygon's corners. The engine tells it with `observeDrawnShape`.
- The line's length is in document pixels, as the rectangle's size is, and its angle is read up from level, as the straight-edge's: 24° up to the right, -45° down to the right.
- Sides shows from the third corner on. With fewer, ↵ closes nothing, so there are no sides to count.
- A polygon with no outline shows its placed sides as a 1 px ink line, or its first two corners would have nothing between them. No frame draws it.
- Over the first corner that corner is a vermilion ring, as DESIGN.md has it for the polygonal lasso and the vector polygon.
- A closed polygon is stored with the corners clicked. It used to have its first corner twice.
- `selectionStyle` now lists what the selected objects differ in (`mixed`). A paint is on if any of them has it, and its width, ends and corners are compared among those that do.
- A fill or an outline that only some of the objects have is Mixed too, with its switch off: turning it on, or choosing a colour, gives it to all of them. No frame draws it.
- The mixed opacity slider is a plain ink rail, as 24k draws it. The shared slider had it in hairline, but nothing used it yet.
- The brush card's Outline width and Opacity say Mixed as well. No frame draws the card with several objects selected.
