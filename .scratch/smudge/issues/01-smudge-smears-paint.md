# 01: Smudge smears paint

**What to build:** The artist picks a Smudge tool, next to the eraser, and drags across a paint layer to smear the paint that is already there. Nothing new is laid down: the tool only moves existing pixels, transparency included, so paint can be pulled into empty areas and emptiness pulled into paint. It reads and writes the active layer alone. The dab takes the shape of the brush tool's current tip, at a fixed size and strength for now. A whole stroke is one undo step.

Smudge is the first tool that reads the layer while writing it. A normal stroke only adds new paint to a separate stroke buffer, which holds nothing to drag, so smudge needs its own stroke path: take a copy of the layer when the stroke begins, read from and write back to the layer as the stroke moves, and land the result as one stroke when it ends. The filter preview already works in this copy-then-write shape and is the model to follow. This is built standalone; it does not wait for live brushes or wet mixing.

**Blocked by:** None (can start immediately)

**Status:** done; the stroke-start copy's cost and tip-set frames tracked in [06](06-smudge-copies-only-the-tiles-it-touches.md)

- [x] A Smudge tool sits after the eraser in the left toolbar, with a tooltip saying it works on paint layers
- [x] A registry command selects the tool, bound to `s` by default; confirm no existing default binding uses plain `s`, and pick another free key if one does
- [x] Dragging over painted pixels moves them along the stroke; pixels read back through the engine facade show colour carried from where the stroke began towards where it ended
- [x] Dragging from paint into an empty area carries paint in; dragging from an empty area into paint carries transparency in
- [x] No current colour is deposited: a smudge stroke over an untouched empty layer leaves it empty
- [x] Only the active layer changes; layers above and below read back identical
- [x] The dab uses the brush tool's current tip shape
- [x] One undo restores the layer to how it was before the stroke, and redo brings the stroke back
- [x] A cancelled stroke leaves the layer unchanged
- [x] The smudged layer survives a reload, as any painted stroke does
- [x] On a vector layer the tool stays selectable and pressing shows the existing "holds shapes" notice instead of drawing
- [x] A locked layer is not changed
- [x] The cost of a smudge stroke on a large document is measured and recorded with the benchmark results, since the layer copy at stroke start is new work
- [x] The architecture document's decision on smudge and its deferred-features table say smudge is built standalone and that wet mixing and live brushes remain deferred

**Not in this ticket, by decision:** smudge that mixes in the current colour; reading from the composited picture instead of the active layer ("sample all layers"); smudge as a property of every brush. Size and strength controls, selections, and masks are tickets 02, 03 and 04.
