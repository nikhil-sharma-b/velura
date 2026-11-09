# 02: Node tool picks anchors and paths reliably

**What to build:** With the node tool, dragging an anchor moves the anchor. A handle only takes priority when it has been pulled out and is visibly separate from its anchor; a handle that sits on its anchor never steals the drag. Clicking inside a filled path (not just on its outline) selects it for node editing, so its anchors and handles appear.

Found in browser QA of v2 (ticket 22): on a pen path closed on its first anchor, every drag on an anchor pulled out a handle and left the anchor in place (reproduced on three anchors, selected or not). Clicking inside the filled shape with the node tool did nothing; only clicks on the outline selected it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Dragging a corner anchor (no extended handles) moves the anchor, with one undo step
- [ ] Dragging an extended handle still reshapes the curve
- [ ] A handle coincident with its anchor never wins the hit test over the anchor
- [ ] Clicking inside a filled path with the node tool selects it and shows its nodes
- [ ] Unit tests for node hit-test priority; studio spec drags an anchor and checks it moved
