# 03: Dragging moves every selected node

**What to build:** Dragging a selected anchor moves all selected nodes (across paths) by the same amount, handles travelling with their anchors, as one undo step. Dragging an unselected anchor makes it the only selection first. Ctrl locks the drag to horizontal or vertical, whichever the pointer has moved further along. Snapping applies to the grabbed node; the rest follow its snapped offset. Arrow keys nudge the selection 2 document px (Shift: 20 px; Alt: one screen pixel at the current zoom); a held key makes one undo step.

**Blocked by:** 02

**Status:** done (464db39)

- [x] Multi-node drag across two paths, one undo step
- [x] Ctrl axis lock; snap follows grabbed node
- [x] Arrow / Shift+arrow / Alt+arrow nudge, held key coalesced, palette entries for nudges not needed
- [x] Unit test for moving a set of nodes; browser spec drags two nodes and undoes once
