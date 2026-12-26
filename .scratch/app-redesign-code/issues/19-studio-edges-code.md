# 19: Studio edges: reveal, pin and veil

**What to build:** The studio opens as an empty sheet. Tools fade in when the pen rests near an edge and go when a stroke starts, and each edge can be pinned open. The floating rail and top bar are gone.

**Blocked by:** 16 (studio chrome split), 18 (shared controls), 40 (version history tests), app redesign 02 (design)

**Status:** done: branch `app-redesign-code/studio-edges`

- [x] Frames 1, 2, 2a, 2c, 2d, 3, 4 and 4a: left edge holds the tools, top edge the library, document name, sync slot, undo, redo and Share & export, right edge the layer thumbnails, bottom edge the current brush, colours, size and zoom
- [x] An edge reveals only after the pen or mouse rests about 400 ms in its 24 px strip with nothing pressed; each edge reveals on its own; it hides in 120 ms, and at once when a stroke starts
- [x] Never mid-stroke: a stroke that runs to the edge reveals nothing
- [x] Only the icons take the pointer. A stroke started on the veil paints on the canvas and hides the tools
- [x] ` (backtick) shows or hides every edge and can be rebound; Tab still moves focus, and focusing a control reveals its edge
- [x] Each revealed edge shows its pin (off: ink outline; on: filled vermilion; tooltips "Pin tools" / "Unpin tools"); pins are remembered on this device
- [x] The active tool has the 36 px ink 8% disc behind its icon
- [x] Opening, closing or pinning an edge never moves or resizes the canvas
- [x] Leftover controls go where app redesign 38 puts them, each in its own ticket: 20 (brush load, sample, taper, eraser mode, Edit brush…), 22 (eraser tip), 32 (pen), 39 (name, paper, board, drying, import, new artwork). Those, and the options that 25, 26, 28 and 30 will replace, stay reachable until their ticket lands, so no tool loses a setting on the way
- [x] Move selection outline (⇧V), zoom in and out, rotate, flip and reset view have no button; their keys and the palette still run them
- [x] Touch and keyboard reach every edge without hovering
- [x] Browser tests cover dwell, hide on stroke, draw-through, pin and backtick; tests that drove the rail and top bar use the edges

## Notes

- Until their tickets land: load, sample, opacity or strength, smoothing, the pen and Brush editor are buttons at the bottom left (20, 32); size opens from the brush dot (20); the brush popovers open from the current brush (22); taper, shape, tolerance and feather hang off a bar at the top centre with the selection tools or the vector tools (20, 28, 30); a second press on the eraser swaps pixels and shapes (20); paper, board, drying and new artwork are on the top edge (39); version history opens from the sync slot (21, 34).
- The vector tools show on a vector layer, or once a key takes one up; the old rail always had them.
- The brush editor stands where the layer panel opens, beside the thumbnails, so opening one closes the other until 24 and 26 draw both.
- The export button is still "Export or import"; 33 makes it Share & export.
- Resting on a ruler reveals its edge too, as the ruler is where the window's edge is.
- Colour and version history no longer close each other: they no longer share a place.
- A new document now starts empty. The green and pink test blocks are painted only for the engine harness (`testScene` in `createEngine`).
