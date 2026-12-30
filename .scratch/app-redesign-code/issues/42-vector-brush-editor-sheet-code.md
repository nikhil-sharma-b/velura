# 42: Vector brush editor sheet

**What to build:** A vector brush is edited in the same sheet as a raster one, with the preview in view and the painting beside it, instead of in a dialog over it.

**Blocked by:** app redesign 39 (design), 24 (brush editor sheet), 08 (brush editor states)

**Status:** done: branch `app-redesign-code/vector-brush-editor-sheet`

- [x] Edit brush… in the vector brush card opens it (38j) and closes the card, for built-in brushes too. The dialog is gone, and so is Edit… in the library's card menu, which 3f and 3g do not draw
- [x] Same place, size, header, preview, footer, Esc and tooltips as the raster sheet, from the same components, with three tabs: Width, Texture, and Nib, Pattern or Scatter (39a–39k)
- [x] Caps shows a picture over each word (39a): the segmented control with pictures of DESIGN.md Components, the same component as Line ends and Corners in 46, with Shape style's ends ghosted
- [x] The preview is drawn by the engine with the edited brush, and new strokes use it at once
- [x] Dots, Edited, Built-in, Save, Save as new and Reset follow the rules of 24 (39d, 39l)
- [x] Settings that do not reach the brush are disabled, not hidden, with the line at the top of the tab (39j, 39p), and so is what pressure drives while it is off (39m), and Minimum width with a nib on
- [x] A shape's role, the axis and the refused choice are as 39e–39h and 39o draw them: no toast, the reason in the label line. A pattern that keeps no shapes has them fixed (39i)
- [x] Spacing, Size, Pressure curve and Offset jitter move along their sliders as DESIGN.md Brush editor rule 19 says, so small values can be set
- [x] Make pattern brush and Make scatter brush in the library open the sheet as "New" with Save alone (39n)
- [x] Shapes already drawn keep the brush they were drawn with
- [x] Matches 39a–39p, light and dark; DESIGN.md Brush editor rules 16 to 22

## Notes

Found while building 24, which kept the dialog as nothing was drawn for vector brushes. The dialog also draws a separator above its first section (`index >= 0` in `vector-brush-editor.tsx`); it goes with the dialog.

Decisions made while building, where no frame or rule said:

- The sheet's frame, preview, footer, select and segmented control with pictures are shared (`brush-sheet.tsx`, `choice-setting.tsx`, `cap-picture.tsx`); 46 can reuse `PICTURE_SEGMENTS`.
- Words no frame draws: under Split, "The art starts afresh at a sharp turn"; on a scatter's Width tab, "Only pressure and thinning reach a scatter’s width."; on its Texture tab, "A scatter keeps its own shapes: only smoothing and paper grain reach it."; on an own pattern with no kept shapes, "This pattern keeps no shapes to choose from, so its axis and caps are fixed."
- Making a pattern or scatter brush takes up the vector brush tool, which lets go of the selected shapes. A second one is "Pattern brush 2"; Save as new names "X copy", in the set it came from or My brushes.
- A new brush shows "New" and no dots. Closed and opened again, Reset goes back to the brush as it was then.
- A refused axis says why under Spine axis, as a refused role does under Shapes.
- On a vector layer the sheet edits the vector brush, which is what the bottom edge names, whatever tool is up.
- The raster sheet's select lists now match 4d too: no tick, the chosen one filled, hung from the right end.
