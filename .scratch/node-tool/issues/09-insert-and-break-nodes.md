# 09: Insert and break nodes

**What to build:**
- **Insert** (`Insert`): adds a node at the middle of every selected segment, keeping the curve's shape. New nodes join the selection.
- **Break** (`Shift+B`): splits the path at each selected node into two coincident end nodes. A closed path opens; an open path becomes two path objects, the new one with the same style, directly above the original.

Each is a palette entry and a hint-bar button, disabled when it can't apply. Can't-apply cases from keys surface as a gentle problem message, never an error. One undo step each.

**Blocked by:** 02, 05

**Status:** done

- [x] Insert keeps shape; inserted nodes selected
- [x] Break on closed path opens it; on open path makes two objects with style and order kept
- [x] Palette entries, hint buttons, disabled states
- [x] Unit tests for both; browser spec breaks an open path into two objects

## Notes from implementation

- **Palette entries stay enabled whenever a node is selected.** A command's `available` gates both its palette entry and its key. Disabling Insert/Break in the palette when they can't apply would silence the key too, so the "gentle problem message from keys" could never show. Hint-bar buttons do disable precisely (`hasSegments`, `canBreak`). Open: split key and palette availability if the palette should disable too.
- **No Insert key on Mac keyboards.** `insert` is the only binding, so Mac users reach Insert through the hint-bar button or palette. Open: add a second binding?
