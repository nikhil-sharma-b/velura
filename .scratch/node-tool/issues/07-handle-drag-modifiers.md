# 07: Handle drag modifiers

**What to build:** While dragging a handle: Ctrl snaps its angle to 15° steps, Alt keeps its length and only turns it, Shift moves the opposite handle of a cusp node as a mirror for that drag. Shift+drag on an anchor with no handle pulls a new handle out of it instead of moving the anchor. Ctrl+click on a handle retracts it onto its anchor. The hint bar's text mentions the modifiers while a handle is held.

**Blocked by:** 04

**Status:** done

- [x] Ctrl angle snap, Alt length lock, Shift mirror
- [x] Shift+drag pulls a handle out of a handleless anchor
- [x] Ctrl+click retracts a handle, one undo step
- [x] Unit tests for angle snap and length lock
