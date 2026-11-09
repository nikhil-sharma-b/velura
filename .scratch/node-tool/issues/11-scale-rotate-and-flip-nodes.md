# 11: Scale, rotate and flip selected nodes

**What to build:** With two or more nodes selected, Inkscape's keys transform them about the centre of their bounds: `<` / `>` scale by 2 document px (Alt: one screen pixel), `[` / `]` rotate by 15° (Alt: one screen pixel at the selection's radius), `H` / `V` flip horizontally / vertically. Handles move with their anchors. With one node selected, `<` / `>` scale its handles and `[` / `]` turn them about the anchor. A held key makes one undo step. Flip horizontal / vertical are palette entries and hint-bar buttons. Keys never fire while typing in a field.

**Blocked by:** 03

**Status:** done

- [x] `<` `>` `[` `]` `H` `V` for many nodes and for one node
- [x] Held key coalesced into one undo step
- [x] Flip palette entries and hint buttons
- [x] Unit tests for the node transform

## Notes from implementation

- **Shared keys keep their old palette labels.** `[` `]` (brush size), `<` `>` `,` `.` (view rotate) and `H` (canvas flip) hand over to the node transform while nodes are selected, but their palette entries still read "Increase brush size", "Rotate left", "Flip canvas horizontally". With nodes selected, "Rotate left" actually scales them and "Increase brush size" rotates them. Open: make the labels say both, or show the node action when nodes are selected.
