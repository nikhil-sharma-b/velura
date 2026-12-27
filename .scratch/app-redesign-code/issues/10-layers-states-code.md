# 10: Layer sheet states code changes from the design

**What to build:** The code changes app redesign 22's design needs.

**Blocked by:** app redesign 22 (design), 26 (layer sheet and layer menu)

**Status:** done: branch `app-redesign-code/layers-states`

- [x] A focused row shows the foundations ring 2 px inside the row (radius 8), replacing the select button's 1 px ring; the eye, lock, blend field and footer buttons keep the 2 px ring with a 2 px gap they already have
- [x] The list is one Tab stop with a roving focus: ↑ ↓ move between rows, → opens a group and ← closes it (or moves to its group), Enter makes the layer active, F2 renames, Shift+F10 or the context key opens the row's menu; Tab then reaches that row's lock and eye
- [x] Once the lock is hover-only (06), it also shows while it has focus; eye, lock and footer buttons show their tooltips on keyboard focus as on hover
- [x] The row lands at the top of the group. Drop inside a group: vermilion 10% fill with a 1 px vermilion line (radius 8, inset 4) on the group row, its meta line reads "Drop to move inside" in vermilion-ink, and no line is drawn; drop the "Move into group" tag; a closed group opens after 600 ms over its middle
- [x] An empty layer's dashed outline uses ink-2 (today muted-foreground at 50%); its preview keeps "— empty"
- [x] Thumbnails: a hairline tile, still, until the engine first draws each one, then fade the picture in over 120 ms; names and controls render at once
- [x] Kind badge on the thumbnail's bottom-right corner, 16 px (paper-raised, hairline, 12 px ink-2 icon): PenNib for a vector layer (replacing BezierCurve, also on the Add vector layer button), Image for a placed photo (new); the meta line starts with "Vector" or "Photo"
- [x] A placed photo's row loses its Move, scale or rotate and Paint on buttons; the row menu gains "Paint on it (changes the photo)" in place of Clear layer, beside Move, scale or rotate ⌘T; Filters is disabled there, with "Image" in place of › (app redesign code 13)
- [x] The placed-photo refusal toast shows the Image icon in ink-2 (not sonner's info icon) and gains an Add mask button before Paint on it, which adds a mask to that layer and starts painting it
- [x] Painting the mask: the mask thumbnail keeps its 2 px ring with no gap, in vermilion; the row's meta line reads "Painting the mask" in vermilion-ink; the footer's mask button shows as on (ink 8%, aria-pressed) with the tooltip "Paint the layer"

## Notes

- Items 1, 3, 5, 7, 8 and 10 were done in 26. So was the drop inside a group, all but opening a closed group after 600 ms.
- The keys work from a row and from its lock and eye. After a click on a row the arrows still pan the canvas, as they did: they move between rows once the keyboard has brought the focus there.
- Tab comes to the active layer's row, or back to the row it left. A group is reached by its caret, with the ring round the whole row, so Enter on it opens and closes it. → on an open group, and ← on a row in no group, do nothing.
- The … button (26) is out of the Tab order and only for a finger: Shift+F10 and the context key open the menu, and Escape gives the row its focus back.
- The lock's and eye's tooltips name the layer when a key brought the focus ("Lock Glow", 22b, 22c) and don't under the pointer ("Lock layer", 6e).
- A group opened by holding a row over it stays open, wherever the row is let go.
- The engine draws a thumbnail as its row appears, wherever it can, so the hairline tile is only seen while it can't: a document opening, or a stroke in hand.
- Add mask in the toast paints the mask that is there, if the layer has got one since. It is one undo step.
- Toast buttons are now as 22k draws them, in every toast that has one: medium weight, 12 px at the sides, 8 px apart, the toast 134 px high. The photo's name is not bold in that toast.
- Dark `ink-3` is still #8C857A where the frames have #5E5950, which shows on hidden rows. That is 06's to change.
