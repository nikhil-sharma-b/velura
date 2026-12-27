# 24: Brush editor sheet

**What to build:** The brush editor becomes a sheet on the right with the stroke preview always in view, so the artist can tune a brush while seeing the painting.

**Blocked by:** 19 (studio edges), 20 (bottom edge), app redesign 04 and 38 (design)

**Status:** done: branch `app-redesign-code/brush-editor`

- [x] Opens from "Edit brush…" in the brush card, which closes (2e); there is no edge button for it
- [x] Sheet 360 wide, inset 28, over the painting; the canvas does not move and the bottom edge stays live (4a)
- [x] The preview sits above six tabs in two rows of three: Shape, Scatter, Colour, Grain, Rendering, Dynamics; it redraws on every change
- [x] A vermilion dot marks a setting that differs from the saved brush; Edited and Built-in show beside the name
- [x] Save overwrites your own brush, a built-in one offers only Save as new, and Reset to saved is an icon button with a tooltip; all three are disabled until something changes (4e)
- [x] Settings that do not apply are disabled, not hidden (4b); a failed tip import is said in that control's label line, so nothing below moves (4f)
- [x] Dynamics: one mapping open at a time, the rest folded to a row with a curve thumbnail; arrow keys nudge the focused curve point, Delete removes it, clicking the line adds one (4c)
- [x] Esc closes the editor; tooltips "Close brush editor · Esc", "Reset to saved", "Remove mapping"

## Notes

- Save as new belongs to the editor now that the library no longer offers it. It names the brush "Pencil copy", then "Pencil copy 2", and puts it in the set of the brush it came from, or in My brushes for a built-in one. The new brush is in the hand afterwards and the old one is untouched.
- A brush that has been deleted from the library while it is in the hand has nothing to save over, so it offers only Save as new, without "Built-in".
- The sheet lies over the layer thumbnails and the controls at the top right, as 4a draws it. While it is open they are out of reach of Tab as well. To get to the layers, close the sheet.
- Esc closes the sheet from the canvas too. In zen it leaves zen first.
- Import… is an item in the Tip and Paper lists; the frames draw no place for it. A browser's own decoding error is replaced by 4f's line; a reason Velura gives itself is kept.
- An import goes on the brush as it is when the file has been read, so what was changed meanwhile stays. If another brush was picked up by then, the texture is only added to the list.
- Frame selection is not drawn. It is the last row of Shape, disabled for a tip with one frame.
- Also disabled where they do nothing: Hardness on a tip with a texture, and Thrown while the scatter amount is 0.
- Save, Save as new and Reset say why they are off: "Nothing has changed yet".
- The dots go down to a mapping's curve, range and mix. A mapping whose input or parameter was changed counts as a new one, so it has all three. A folded mapping has one when any of them changed, and a removed one leaves only Edited.
- A mapping's range moves in steps of 1%. For Size it was 16%, as its range goes to 1600%.
- The settings under Rendering still come and go with the medium, as design 20 draws them. One Paint switch for the three is 08, with the fade, the colour slots, the scatter card and the loading states.
- Vector brushes keep their dialog. Their sheet has to be drawn first: app redesign 39, then 42.
