# 30: Vector bar and style panel

**What to build:** On a vector layer the same top-centre bar holds the shape, pen, node and vector brush tools, with fill, outline and width beside them.

**Blocked by:** 28 (selection and transform bar), app redesign 08 (design)

**Status:** done: branch `app-redesign-code/vector-bar`

- [x] The bar holds Object selection (V), Rectangle (U), Ellipse, Line, Polygon, Pen (P), Node (N) and Vector brush, then Fill, Outline, Width and the tool's options, in the same 636 width
- [x] Drawing a shape shows a dashed box with the live shape and a size pill (8a); fill, outline and width in the bar set the next shape
- [x] Pen: placed nodes are paper squares, the current one is ink, a dashed line runs to the cursor, and hovering the first node closes the path (8b)
- [x] The style panel opens under the Fill or Outline chip (8c): Fill and Outline with a colour and a switch, Opacity, Line ends, Corners, Transform, Duplicate, Bring to front, Send to back, Delete, and Join for curves
- [x] Node tool markers by type; hovering a segment shows the insert point; the bar has the node type, Break, Join and Delete (8d)
- [x] The vector brush draws with the bottom edge's brush, colour and size, and its bar says so (8e)
- [x] The shape popover and the vector tools 19 left in a bar at the top centre (`tool-bar.tsx`, `tool-options.tsx`) are gone; picking a vector tool off a vector layer behaves as it does today

## Notes

- `vector-bar.tsx` is the bar, `shape-style-panel.tsx` the panel, `vector-nodes.tsx` what the pen and the node tool draw, `draw-box.tsx` the dashed box and its size.
- The panel opens in one place under the bar whichever chip opened it, as 8c draws it. With nothing selected it has no row of actions.
- Join is in a second row of the panel, there only while the selection has curves: merged, and by a segment. No frame draws it.
- A fill or an outline turned off keeps its colour, width, ends and corners for the session, and comes back with them, through undo too. The document does not store it, so after a reload the panel falls back to the tool's settings.
- The line tool shows the fill set for the next shape, as 24d does, though a line takes none. Its outline cannot be turned off.
- Enter ends the pen's path and leaves it open, in place of the "Finish open path" button, which no frame draws. The palette still has the command.
- The hints above the bottom edge are gone, as no frame draws them; the bar's tip has the one key each tool has room for.
- The insert point is on a path being edited. A double-click adds the node; a press on a segment still bends it.
- In the node bar, Join is dim while nodes other than two ends are picked, as in 8d and 24g. ⇧J still joins the whole path from any of its nodes.
- With no node picked the type reads "None", dim. "Symmetric" is too long to leave the tip any room, so it has none.
- The selection has the box and four corners of 8c. Pressing a corner brings up the transform box and scales by it in the same drag.
- 24i and 24j draw an off switch with its knob at the right. The app has the shared switch, knob left. The small keycap has the filled ⇧ of the shared `Kbd`, as noted in 28.
- Width opens a slider on click. No frame draws it open.
- Finished here for 12: the size of an ellipse, the node type menu, Mixed and "N of M nodes", Join dimmed, paints that are off, "Empty layer", and the bar and panel by keyboard. What the drawn bar has no place for is in 46.
