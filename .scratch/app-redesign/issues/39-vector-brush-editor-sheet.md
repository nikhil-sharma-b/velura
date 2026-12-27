# 39: Vector brush editor as a sheet

**What to build:** Frames for editing a vector brush in the sheet raster brushes use, so both kinds are edited the same way, beside the painting.

**Blocked by:** 04 (brush editor), 20 (brush editor remaining states)

**Status:** ready-for-agent

- [ ] The sheet for each kind of vector brush: profile (pressure curve, start and end taper, caps), calligraphy, pattern and scatter
- [ ] Which tabs there are, or that there are none, and why; the preview stays above them
- [ ] A pattern's shapes and their roles, axis, fit and corners; a scatter's spacing, size and jitters
- [ ] Name: whether it is edited here or only by Rename in the library
- [ ] Save, Save as new, Reset, Edited and Built-in as for a raster brush; a shipped vector brush can be opened, which today it cannot
- [ ] The way in: Edit brush… in the vector brush card and Edit… in the library's card menu
- [ ] What the shapes already drawn with the brush do while it is edited and once it is saved
- [ ] Settings that do not apply are disabled, not hidden; a problem is said in the label line
- [ ] Frames in `design.figcraft` on "Studio — brush editor" at 1440×900, dark twins on the "(dark)" page, foundations only
- [ ] DESIGN.md has the new places and behaviour, and app redesign code 42 is updated to match

## Notes

Found while building app redesign code 24: 4a–4f and 20a–20r draw raster brushes only. Today a vector brush is edited in a dialog over the painting (`features/studio/components/vector-brush-editor.tsx`), opened by Edit… on an own brush in the library.
