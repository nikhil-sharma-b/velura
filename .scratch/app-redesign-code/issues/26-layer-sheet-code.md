# 26: Layer sheet and layer menu

**What to build:** The right edge shows round layer thumbnails that open into the full layer sheet: rename, reorder, groups, masks, clipping, blend and opacity, with a menu on each row.

**Blocked by:** 19 (studio edges), app redesign 06 and 09 (design: the sheet, and the row menu in 9f)

**Status:** done: branch `app-redesign-code/layer-sheet`

- [x] Collapsed, the right edge shows round thumbnails and the stack icon, "Show layers" (6a, there since 19); the sheet replaces them, and the layer panel 19 opens there, in place, 320 wide, inset 28 (6b)
- [x] The sheet follows the right edge's pin: pinned it stays, unpinned it closes when the pen returns to the canvas (19's panel only hides with the edge, and is open again when that comes back); the caret closes it
- [x] A row has a thumbnail, name, meta line (blend and opacity), lock and eye; the lock shows on hover or when locked, and its space is always kept
- [x] Groups open and close with a caret and indent their layers by 16; clipped layers show the elbow arrow; a mask shows its own thumbnail
- [x] Dragging lifts the row, keeps its slot at 35% and draws a vermilion line where it lands (6c)
- [x] Double-click renames in place (6e)
- [x] Blend and opacity below the list act on the active layer; blend modes are grouped by dividers (6d)
- [x] Footer with tooltips: Add layer, Add vector layer, Group, Place an image, Add mask, Duplicate, Delete
- [x] Right-click or … opens the layer menu (9f): Duplicate layer, Clip to layer below, Add mask, Move, scale or rotate, Flip horizontally, Flip vertically, Filters, Clear layer, Delete layer; the Filters submenu opens today's filter dialogs until 27
- [x] Delete, Delete group and Clear always confirm, with "You can undo it afterwards." (6f, 6g)

## Notes

- The frames win over what the code did wherever the two differ.
- The sheet lies over undo, redo, Share, paper, board and the zoom, as 6b draws it. They are hidden and out of the Tab order while it is up; their keys work as ever.
- No frame draws the … button, so it shows only on the active row under a finger, and wherever the keyboard's focus is.
- Groups are never active: a click on a group's row does nothing and its caret opens it. Which groups are open is kept while the studio is, and not saved.
- A group can be duplicated and can have a mask that is painted, both one undo step. Duplicating names only the group "copy".
- "Add mask" adds one, then paints it if there is one already (25b). A click on a mask's thumbnail paints it too; a click on the layer, or the footer's "Paint the layer", goes back. Which group's mask is being painted is saved as `maskedGroupId`, which older documents do without.
- "Clip to layer below" also takes the clip off. The engine clips to the layer below, so the arrow points down at it.
- Move, scale or rotate (⌘T) and the flips work on a placed photo as on a painted layer.
- A finger rests on a row for 400 ms before it can drag it; before that it scrolls the list. Escape puts a lifted row back.
- Destructive buttons in the confirm dialogs have the focus on opening, so Enter says yes.
- Done here from 10 and 13, as the same rows and menu were being built: see the ticks there.
- What the sheet no longer offers is in 43.
