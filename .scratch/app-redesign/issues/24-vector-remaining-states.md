# 24: Vector tools remaining states

**What to build:** The vector states left out of ticket 08.

**Blocked by:** 08

**Status:** done

- [x] Keyboard focus through the bar and style panel
- [x] Ellipse, line and polygon while drawing (polygon side count)
- [x] Node type list open; several nodes selected; two ends selected with Join available
- [x] Style panel with fill off, outline off, and several objects with mixed styles
- [x] A vector layer with nothing on it yet
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — vector": 24a keyboard focus on a tool in the bar (Pen, with its tooltip); 24b on Line ends in the style panel; 24c the ellipse while drawing; 24d the line while drawing; 24e the polygon while drawing; 24f the node type list open; 24g several nodes selected, types mixed; 24h two ends selected, Join available (with its tooltip); 24i fill off; 24j outline off; 24k several objects with mixed styles; 24l a vector layer with nothing on it. Rows from y 3000, two to a row, as the 8x frames.
- Focus is the foundations ring (2 px vermilion, 2 px gap); the bar's and the panel's padding leave room, so it is never clipped. The bar tabs as the selection bar (23): the tools are one stop (← → move, Enter or Space picks), then Fill, Outline, Width and the tool's options; tooltips show on focus. The style panel tabs through the Fill colour and switch, the Outline colour and switch, Opacity, Line ends (one stop), Corners (one stop), then each action; ← → pick within a segmented choice. (new: the code has no roving focus; Tab visits every button.)
- Ellipse (24c) draws as the rectangle does: the shape live in the dashed box, the size pill by the cursor, ⇧ for a circle, as the engine does. Line (24d): a 6 px paper square at the start, the crosshair at the pointer and a pill with length and angle ("399 px · 24°"); the tip reads "⌥ no snapping": the engine's ⌥ turns snapping off and it has no 45° step. (new: the code shows no readout while drawing.)
- Polygon (24e): the engine's polygon is clicked corner by corner, not a regular shape with a set number of sides, so "side count" is a count, not a setting. Corners are 6 px paper squares, the last one ink, as the polygonal lasso's points (23d); the placed sides are drawn; a 2/4 ink dash at 60% runs to the pointer; the fill shows the shape ↵ would close (new: the engine's preview counts the pointer as a corner, though ↵ leaves it out). The bar gains a Sides readout (not a field you set) after Width, and the tip reads "↵ closes". A click on the first corner, a double-click or ↵ closes, Esc cancels, as the engine does. (new: the code shows a hint line, "Click corners · click the first, double-click or press Enter to close", and no count.)
- Node type list (24f): a menu under the bar's node type field, as the layer menu (22j): paper-raised, radius 10, 32 px rows; Cusp, Smooth, Symmetric, Auto with their keys (⇧C, ⇧S, ⇧Y, ⇧A) in the tip colour; the current type is Medium on ink 4%, the hovered one ink 6%; ↑ ↓ and Enter pick, Esc closes. (new: the code changes type only by key or Ctrl-click; there is no field.)
- Several nodes (24g): each selected node is ink. When their types differ the field reads "Mixed" in ink-2, and a pick sets them all; the tip counts them ("2 of 3 nodes"), the code's "2 of 3 nodes selected" shortened to fit. (new: the bar shows no type today; only the node markers differ.)
- Join (24h): when the engine can join (two open ends, of one path or two, or one or two whole open paths), Join is no longer dimmed; its tooltip reads "Join curves ⇧J". ⌥J joins with a segment, as in the engine; in the bar it has no button of its own (no room in the fixed 636), and it keeps its place in the style panel, where Join shows for curves, and in the palette. Two paths become the first one, in its style.
- Fill or outline off (24i, 24j): the switch is off (hairline track, knob left, as Preview off on the filter card) and the swatch keeps the colour at 35%, so switching back brings it back; the bar's chip does the same. With the outline off, Line ends, Corners and the bar's Width dim to 35% and stay in place ("never hidden"). (new: the code shows a slash and "None"; it already disables Line ends and Corners, and Width lives on the rail.)
- Mixed (24k): where the selected objects differ, the panel and the bar say so: a swatch with a dash (paper-raised, ink 24% ring, an 8 px ink-2 dash), "Mixed" in ink-2 in place of a value, the slider with no thumb, a segmented choice with nothing picked. Any change sets every selected object. Values that agree show as usual. (new: the code shows the bottom object's style as though all matched.)
- Empty vector layer (24l): adding a vector layer keeps the current tool, as the engine does; nothing on the canvas belongs to the layer, so the bar's tip reads "Empty layer · U draws"; the style panel has nothing to open for, and Fill, Outline and Width set the next shape. The row thumbnail is the dashed outline of 22h (not shown in 24l). (new: the code says nothing on the canvas or the bar.)
- Node markers follow the code (cusp a diamond, smooth a square, symmetric a square with a dot, auto a circle): 8d, 24f–24h and behaviour note 5 are redrawn to match; 8d had smooth as a circle and cusp as a square, which hid two of the four types.
- Dark twins of 24a–24l are on "Studio — vector (dark)" at the same positions, built from the dark 8a–8d. Shapes, nodes, paths, pills, tooltips and cursors are art-level and stay as in light.
- Foundations → "Controls · Vector (ticket 24)": focus in the bar and on a segmented choice, the polygon being drawn with the readouts, the node type list and the Mixed field, and the off and mixed swatches, with the rules under them.
- The "Vector — behaviour" notes on both pages gain points 8–13.
- Code changes are in app redesign code 12.
