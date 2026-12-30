# 65: Pulling a handle out of a selected node lets the node go

**What to build:** Shift+drag that pulls a handle out of a bare node leaves the node selected, so the handle just pulled stays in sight and can be taken again.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] After a Shift+drag on a selected node with no handles, the node is still selected and its handle is shown
- [ ] A Shift+click without a drag still takes it out of the selection, or puts it in

## Notes

Found while building 46. `pressNode` (`engine/doc/node-tool.ts`) toggles the node on the press, before it is known whether the press will be a drag. With no selected node beside it, the new handle is hidden as soon as the pointer is lifted.
