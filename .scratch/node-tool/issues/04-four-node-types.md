# 04: Four node types: cusp, smooth, symmetric, auto-smooth

**What to build:** A node's boolean smooth flag becomes a type, matching Inkscape:
- **cusp**: handles independent.
- **smooth**: handles collinear, lengths independent (today's smooth).
- **symmetric**: handles collinear and equal length.
- **auto**: handles worked out from the neighbours (a third of each chord along the neighbour chord) and re-solved whenever the node or a neighbour moves; dragging an auto node's handle makes it smooth.

Saved documents migrate (smooth → smooth, not smooth → cusp) and round-trip through save, load, SVG export and undo. Commands on the selected nodes: Make cusp `Shift+C`, Make smooth `Shift+S`, Make symmetric `Shift+Y`, Make auto-smooth `Shift+A`, each a palette entry and a hint-bar button (replacing "Smooth / corner"), disabled with nothing selected. Converting a handleless cusp pulls handles out along the neighbour chord. Ctrl+click on a node cycles the four types. Anchor markers differ: cusp diamond, smooth square, symmetric square with a dot, auto circle.

**Blocked by:** 02

**Status:** done (c3a93e0)

- [x] Type field, migration, save/load/export/undo round-trip
- [x] Handle drag obeys type; auto re-solves when a neighbour moves
- [x] Shift+C/S/Y/A, palette entries, hint buttons, Ctrl+click cycle
- [x] Marker per type
- [x] Unit tests per type for handle drag and conversion
