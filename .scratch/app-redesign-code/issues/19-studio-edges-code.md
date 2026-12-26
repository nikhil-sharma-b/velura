# 19: Studio edges: reveal, pin and veil

**What to build:** The studio opens as an empty sheet. Tools fade in when the pen rests near an edge and go when a stroke starts, and each edge can be pinned open. The floating rail and top bar are gone.

**Blocked by:** 16 (studio chrome split), 18 (shared controls), 40 (version history tests), app redesign 02 (design)

**Status:** ready-for-agent

- [ ] Frames 1, 2, 2a, 2c, 2d, 3, 4 and 4a: left edge holds the tools, top edge the library, document name, sync slot, undo, redo and Share & export, right edge the layer thumbnails, bottom edge the current brush, colours, size and zoom
- [ ] An edge reveals only after the pen or mouse rests about 400 ms in its 24 px strip with nothing pressed; each edge reveals on its own; it hides in 120 ms, and at once when a stroke starts
- [ ] Never mid-stroke: a stroke that runs to the edge reveals nothing
- [ ] Only the icons take the pointer. A stroke started on the veil paints on the canvas and hides the tools
- [ ] ` (backtick) shows or hides every edge and can be rebound; Tab still moves focus, and focusing a control reveals its edge
- [ ] Each revealed edge shows its pin (off: ink outline; on: filled vermilion; tooltips "Pin tools" / "Unpin tools"); pins are remembered on this device
- [ ] The active tool has the 36 px ink 8% disc behind its icon
- [ ] Opening, closing or pinning an edge never moves or resizes the canvas
- [ ] Leftover controls go where app redesign 38 puts them, each in its own ticket: 20 (brush load, sample, taper, eraser mode, Edit brush…), 22 (eraser tip), 32 (pen), 39 (name, paper, board, drying, import, new artwork). Those, and the options that 25, 26, 28 and 30 will replace, stay reachable until their ticket lands, so no tool loses a setting on the way
- [ ] Move selection outline (⇧V), zoom in and out, rotate, flip and reset view have no button; their keys and the palette still run them
- [ ] Touch and keyboard reach every edge without hovering
- [ ] Browser tests cover dwell, hide on stroke, draw-through, pin and backtick; tests that drove the rail and top bar use the edges

## Notes

Every new document starts with a green and a pink test block painted into Layer 1 at the top left (`seedScene` in `engine/doc/scene.ts`). The top bar mostly hides them today; once it is gone, the sheet does not look empty. Some engine tests look for these blocks.
