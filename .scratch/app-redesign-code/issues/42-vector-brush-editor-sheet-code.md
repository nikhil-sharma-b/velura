# 42: Vector brush editor sheet

**What to build:** A vector brush is edited in the same sheet as a raster one, with the preview in view and the painting beside it, instead of in a dialog over it.

**Blocked by:** app redesign 39 (design), 24 (brush editor sheet), 08 (brush editor states)

**Status:** ready-for-agent

- [ ] Opens from the vector brush card and from Edit… in the library, and the dialog is gone
- [ ] Same place, size, header, preview, footer, Esc and tooltips as the raster sheet, from the same components
- [ ] Every setting of the dialog is there for profile, calligraphy, pattern and scatter brushes, laid out as 39 draws them
- [ ] Dots, Edited, Built-in, Save, Save as new and Reset follow the rules of 24
- [ ] Shapes already drawn with the brush behave as 39 decides
- [ ] Settings that do not apply are disabled, not hidden

## Notes

Found while building 24, which kept the dialog as nothing is drawn for vector brushes. The dialog also draws a separator above its first section (`index >= 0` in `vector-brush-editor.tsx`).
