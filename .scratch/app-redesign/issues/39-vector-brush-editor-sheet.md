# 39: Vector brush editor as a sheet

**What to build:** Frames for editing a vector brush in the sheet raster brushes use, so both kinds are edited the same way, beside the painting.

**Blocked by:** 04 (brush editor), 20 (brush editor remaining states)

**Status:** done

- [x] The sheet for each kind of vector brush: profile (pressure curve, start and end taper, caps), calligraphy, pattern and scatter
- [x] Which tabs there are, or that there are none, and why; the preview stays above them
- [x] A pattern's shapes and their roles, axis, fit and corners; a scatter's spacing, size and jitters
- [x] Name: whether it is edited here or only by Rename in the library
- [x] Save, Save as new, Reset, Edited and Built-in as for a raster brush; a shipped vector brush can be opened, which today it cannot
- [x] The way in: Edit brush… in the vector brush card and Edit… in the library's card menu
- [x] What the shapes already drawn with the brush do while it is edited and once it is saved
- [x] Settings that do not apply are disabled, not hidden; a problem is said in the label line
- [x] Frames in `design.figcraft` on "Studio — brush editor" at 1440×900, dark twins on the "(dark)" page, foundations only
- [x] DESIGN.md has the new places and behaviour, and app redesign code 42 is updated to match

## Notes

Found while building app redesign code 24: 4a–4f and 20a–20r draw raster brushes only. Today a vector brush is edited in a dialog over the painting (`features/studio/components/vector-brush-editor.tsx`), opened by Edit… on an own brush in the library.

## Design decisions

- **Three tabs** (the owner's choice): Width, Texture, and a third named after the brush, Nib, Pattern or Scatter. Same tab control as the raster sheet, in one row, so the preview, header and footer do not change place.
- **Frames** 39a–39p on "Studio — brush editor" (2811) and its dark twin (21097): Width 39a, Texture 39b, Nib 39c and 39d, Pattern 39e–39i and 39o, Scatter 39k, settings that do not reach a brush 39j, 39m and 39p, a built-in edited 39l, a new brush 39n.
- **Caps** (39a, 39j, 39l, 39m) has a picture over each word, as Line ends and Corners in the style panel do (40). Shape style takes the shape's own Line ends, so its ends are ghosted.
- **What reaches a pattern or scatter brush** was read from the engine (`engine/brush/vector-brush-art.ts`): only Pressure controls width, Velocity thinning, Smoothing and Paper grain. The dialog also offers the rest, which do nothing; the sheet disables them and says why.
- **Way in:** Edit brush… in the vector brush card (38j, now enabled in both themes). The library's Edit… goes: 3f and 3g draw no such item for any brush.
- **Name:** only by Rename in the library, as for raster brushes. A brush made from shapes is saved as Pattern brush or Scatter brush.
- **Shapes already drawn** keep the brush they were drawn with; the engine stores a copy in each object. Applying the brush again changes them.
- Foundations → "Controls · Vector brush sheet and lost controls (tickets 39, 40)".
