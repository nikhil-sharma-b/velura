# 65: Pulling a handle out of a selected node lets the node go

**What to build:** Shift+drag that pulls a handle out of a bare node leaves the node selected, so the handle just pulled stays in sight and can be taken again.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/pulling-a-handle-lets-the-node-go`

- [x] After a Shift+drag on a selected node with no handles, the node is still selected and its handle is shown
- [x] A Shift+click without a drag still takes it out of the selection, or puts it in

## Notes

Found while building 46. `pressNode` (`engine/doc/node-tool.ts`) toggles the node on the press, before it is known whether the press will be a drag. With no selected node beside it, the new handle is hidden as soon as the pointer is lifted.

Done:

- The press keeps a selected bare node selected; a click takes it out on release, a drag does not. A node with handles is still toggled on the press, as no drag pulls anything out of it.
- A click that takes a node out settles on the release, not on the next frame, as the rubber band does.
- A press that never becomes a drag now makes no node edit. Before, Ctrl+click on a handle off a 15° step turned it to the nearest step instead of taking it back.
- State compared with 40h, light and dark. Nothing drawn changed.
