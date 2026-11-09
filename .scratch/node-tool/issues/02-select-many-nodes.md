# 02: Select many nodes; the tool is called "Node tool"

**What to build:** The node selection becomes a set of nodes, possibly across several edited paths, as in Inkscape. Click selects one node; Shift+click toggles a node; dragging on empty canvas draws a rubber band that selects the edited paths' nodes inside it (Shift adds); Ctrl+A selects all nodes of the edited paths; Escape clears the node selection, a second Escape clears the path selection; Tab / Shift+Tab move to the next / previous node. Clicking inside a path's fill still selects that path rather than starting a rubber band. Selected anchors are filled, others hollow; handles show only for selected nodes and their neighbours. The existing smooth/corner and delete buttons act on every selected node. The toolbar and palette call it "Node tool" and `n` picks it. The hint bar shows "3 of 12 nodes selected".

**Blocked by:** 01

**Status:** done (0b744bf)

- [x] Click, Shift+click, rubber band (Shift adds), Ctrl+A, Escape twice, Tab / Shift+Tab
- [x] Selection pruned when geometry changes or undo removes nodes
- [x] Handles drawn only around selected nodes
- [x] "Node tool" label, `n` keybind, selected-node count in the hint bar
- [x] Unit tests for the selection rules; browser spec for rubber band and Shift+click
