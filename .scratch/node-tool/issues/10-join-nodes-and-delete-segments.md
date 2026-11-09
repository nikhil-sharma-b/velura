# 10: Join nodes and delete segments

**What to build:**
- **Join nodes** (`Shift+J`): with exactly two selected end nodes of open paths on the same layer, merges them into one node at their midpoint. Same path: it closes. Different paths: they become one path object with the first path's style.
- **Join with segment** (`Alt+J`; Inkscape has only a button): connects the two selected end nodes with a new straight segment instead of merging them.
- **Delete segment** (`Alt+Delete`): removes the segment between two selected neighbouring nodes. A closed path opens; an open path splits into two objects, as Break does.

Each is a palette entry and a hint-bar button, disabled when the selection doesn't fit (e.g. join needs two end nodes). One undo step each.

**Blocked by:** 09

**Status:** done

- [x] Join merges (closes same path, merges two paths into one object)
- [x] Join with segment adds a straight segment
- [x] Delete segment opens or splits the path
- [x] Palette entries, hint buttons, disabled states
- [x] Unit tests for each; browser spec breaks then joins back to the original shape
