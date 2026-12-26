# 26: Layer sheet and layer menu

**What to build:** The right edge shows round layer thumbnails that open into the full layer sheet: rename, reorder, groups, masks, clipping, blend and opacity, with a menu on each row.

**Blocked by:** 19 (studio edges), app redesign 06 and 09 (design: the sheet, and the row menu in 9f)

**Status:** ready-for-agent

- [ ] Collapsed, the right edge shows round thumbnails and the stack icon, "Show layers" (6a, there since 19); the sheet replaces them, and the layer panel 19 opens there, in place, 320 wide, inset 28 (6b)
- [ ] The sheet follows the right edge's pin: pinned it stays, unpinned it closes when the pen returns to the canvas (19's panel only hides with the edge, and is open again when that comes back); the caret closes it
- [ ] A row has a thumbnail, name, meta line (blend and opacity), lock and eye; the lock shows on hover or when locked, and its space is always kept
- [ ] Groups open and close with a caret and indent their layers by 16; clipped layers show the elbow arrow; a mask shows its own thumbnail
- [ ] Dragging lifts the row, keeps its slot at 35% and draws a vermilion line where it lands (6c)
- [ ] Double-click renames in place (6e)
- [ ] Blend and opacity below the list act on the active layer; blend modes are grouped by dividers (6d)
- [ ] Footer with tooltips: Add layer, Add vector layer, Group, Place an image, Add mask, Duplicate, Delete
- [ ] Right-click or … opens the layer menu (9f): Duplicate layer, Clip to layer below, Add mask, Move, scale or rotate, Flip horizontally, Flip vertically, Filters, Clear layer, Delete layer; the Filters submenu opens today's filter dialogs until 27
- [ ] Delete, Delete group and Clear always confirm, with "You can undo it afterwards." (6f, 6g)
