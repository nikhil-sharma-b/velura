# 10: Layer sheet states code changes from the design

**What to build:** The code changes app redesign 22's design needs.

**Blocked by:** app redesign 22 (design), and the 06 sheet layout in code (meta line, footer with the mask button, row menu from 9f, groups that open and close): where that isn't built yet, build these states with it

**Status:** ready-for-agent

- [ ] A focused row shows the foundations ring 2 px inside the row (radius 8), replacing the select button's 1 px ring; the eye, lock, blend field and footer buttons keep the 2 px ring with a 2 px gap they already have
- [ ] The list is one Tab stop with a roving focus: ↑ ↓ move between rows, → opens a group and ← closes it (or moves to its group), Enter makes the layer active, F2 renames, Shift+F10 or the context key opens the row's menu; Tab then reaches that row's lock and eye
- [ ] Once the lock is hover-only (06), it also shows while it has focus; eye, lock and footer buttons show their tooltips on keyboard focus as on hover
- [ ] The row lands at the top of the group. Drop inside a group: vermilion 10% fill with a 1 px vermilion line (radius 8, inset 4) on the group row, its meta line reads "Drop to move inside" in vermilion-ink, and no line is drawn; drop the "Move into group" tag; a closed group opens after 600 ms over its middle
- [ ] An empty layer's dashed outline uses ink-2 (today muted-foreground at 50%); its preview keeps "— empty"
- [ ] Thumbnails: a hairline tile, still, until the engine first draws each one, then fade the picture in over 120 ms; names and controls render at once
- [ ] Kind badge on the thumbnail's bottom-right corner, 16 px (paper-raised, hairline, 12 px ink-2 icon): PenNib for a vector layer (replacing BezierCurve, also on the Add vector layer button), Image for a placed photo (new); the meta line starts with "Vector" or "Photo"
- [ ] A placed photo's row loses its Move, scale or rotate and Paint on buttons; the row menu gains "Paint on it (changes the photo)" in place of Clear layer, beside Move, scale or rotate ⌘T; Filters is disabled there, with "Image" in place of › (app redesign code 13)
- [ ] The placed-photo refusal toast shows the Image icon in ink-2 (not sonner's info icon) and gains an Add mask button before Paint on it, which adds a mask to that layer and starts painting it
- [ ] Painting the mask: the mask thumbnail keeps its 2 px ring with no gap, in vermilion; the row's meta line reads "Painting the mask" in vermilion-ink; the footer's mask button shows as on (ink 8%, aria-pressed) with the tooltip "Paint the layer"
