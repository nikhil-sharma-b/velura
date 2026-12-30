# 43: What the layer sheet no longer offers

**What to build:** A place in the redesign for what the old layer panel could do and the drawn sheet has no control for.

**Blocked by:** app redesign 40 (design), 26 (layer sheet)

**Status:** done: branch `app-redesign-code/layer-sheet-lost-controls`

- [x] A click on a group's row selects the group; Blend and Opacity under the list then change it, and its meta line gives them once they differ from Normal · 100% (40a)
- [x] Strokes still go to the layer that was active; its thumbnail has the vermilion ring and its meta line reads "Painting here" (40a). A click on any layer selects that layer
- [x] The row menu of a layer with a mask holds Paint mask, Disable mask or Enable mask, and Remove mask, in the order drawn (40b, 40c). With the mask off, Paint mask is disabled with "Mask is off" and the mask's thumbnail is crossed out
- [x] "Painting mask" replaces "Painting the mask" everywhere and is not cut short inside a group (22l, 40d)
- [x] Matches 40a–40d and 22l, light and dark; DESIGN.md Layers rules 8, 15, 16 and 17

## Notes

Found while building 26, which follows the frames.

- Which group is in hand is the sheet's, not the document's: it is not saved, and closing the sheet keeps it. Anything that moves the strokes to another layer puts it down.
- With a group in hand, the footer's mask, duplicate and delete buttons are the group's (40a names its bin "Delete group"). Add layer, Add vector layer, Group and Place an image still go by the layer the strokes go to, as do the command palette and ⌘T.
- A group's row is a button like a layer's: Enter takes it in hand, → ← open and close it. Its caret is out of the Tab order.
- With the mask off, the footer's mask button stays as drawn (40c), reads "Enable mask" and turns it back on. A click on the crossed-out thumbnail takes the row in hand. "Add mask" in the placed photo's toast turns an off mask on before painting it.
- The open menu's row no longer shows its lock unless it is locked, as 22j and 40b draw it.
- Under a finger, "Painting mask" runs beneath the row's … button rather than being cut short.
