# 30: Vector bar and style panel

**What to build:** On a vector layer the same top-centre bar holds the shape, pen, node and vector brush tools, with fill, outline and width beside them.

**Blocked by:** 28 (selection and transform bar), app redesign 08 (design)

**Status:** ready-for-agent

- [ ] The bar holds Object selection (V), Rectangle (U), Ellipse, Line, Polygon, Pen (P), Node (N) and Vector brush, then Fill, Outline, Width and the tool's options, in the same 636 width
- [ ] Drawing a shape shows a dashed box with the live shape and a size pill (8a); fill, outline and width in the bar set the next shape
- [ ] Pen: placed nodes are paper squares, the current one is ink, a dashed line runs to the cursor, and hovering the first node closes the path (8b)
- [ ] The style panel opens under the Fill or Outline chip (8c): Fill and Outline with a colour and a switch, Opacity, Line ends, Corners, Transform, Duplicate, Bring to front, Send to back, Delete, and Join for curves
- [ ] Node tool markers by type; hovering a segment shows the insert point; the bar has the node type, Break, Join and Delete (8d)
- [ ] The vector brush draws with the bottom edge's brush, colour and size, and its bar says so (8e)
- [ ] The shape popover and the vector tools 19 left in a bar at the top centre (`tool-bar.tsx`, `tool-options.tsx`) are gone; picking a vector tool off a vector layer behaves as it does today
