# 42: Vector brush editor sheet

**What to build:** A vector brush is edited in the same sheet as a raster one, with the preview in view and the painting beside it, instead of in a dialog over it.

**Blocked by:** app redesign 39 (design), 24 (brush editor sheet), 08 (brush editor states)

**Status:** ready-for-agent

- [ ] Edit brush… in the vector brush card opens it (38j) and closes the card, for built-in brushes too. The dialog is gone, and so is Edit… in the library's card menu, which 3f and 3g do not draw
- [ ] Same place, size, header, preview, footer, Esc and tooltips as the raster sheet, from the same components, with three tabs: Width, Texture, and Nib, Pattern or Scatter (39a–39k)
- [ ] Caps shows a picture over each word (39a): the segmented control with pictures of DESIGN.md Components, the same component as Line ends and Corners in 46, with Shape style's ends ghosted
- [ ] The preview is drawn by the engine with the edited brush, and new strokes use it at once
- [ ] Dots, Edited, Built-in, Save, Save as new and Reset follow the rules of 24 (39d, 39l)
- [ ] Settings that do not reach the brush are disabled, not hidden, with the line at the top of the tab (39j, 39p), and so is what pressure drives while it is off (39m), and Minimum width with a nib on
- [ ] A shape's role, the axis and the refused choice are as 39e–39h and 39o draw them: no toast, the reason in the label line. A pattern that keeps no shapes has them fixed (39i)
- [ ] Spacing, Size, Pressure curve and Offset jitter move along their sliders as DESIGN.md Brush editor rule 19 says, so small values can be set
- [ ] Make pattern brush and Make scatter brush in the library open the sheet as "New" with Save alone (39n)
- [ ] Shapes already drawn keep the brush they were drawn with
- [ ] Matches 39a–39p, light and dark; DESIGN.md Brush editor rules 16 to 22

## Notes

Found while building 24, which kept the dialog as nothing was drawn for vector brushes. The dialog also draws a separator above its first section (`index >= 0` in `vector-brush-editor.tsx`); it goes with the dialog.
