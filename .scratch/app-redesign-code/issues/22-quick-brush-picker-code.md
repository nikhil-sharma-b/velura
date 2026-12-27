# 22: Quick brush picker

**What to build:** The artist clicks the current brush at the bottom edge and switches brushes from a short list with stroke previews, without leaving the painting.

**Blocked by:** 20 (bottom edge), app redesign 03 and 38 (design)

**Status:** done: branch `app-redesign-code/quick-brush-picker`

- [x] The bottom edge shows the current brush (3a); clicking it opens the picker above it (3b), and nothing on the edge moves
- [x] Rows show the brush name and a preview drawn by the brush's own engine; the current brush is marked with the brush tokens
- [x] Picking a brush switches to it and closes the picker; Esc or a stroke closes it too
- [x] "All brushes…" opens the full library (today's until 23)
- [x] On a vector layer the picker lists vector brushes
- [x] With the eraser in hand the edge shows its tip, and the picker offers Solid and Pressure (38k)
- [x] The brush popovers 19 moved to the bottom edge (`brush-chooser.tsx`) are gone

## Notes

- The picker opens on the set the current brush is in. The set's name opens a menu of the others, and the search looks in all of them.
- The list is one height whatever it holds, so the set's name and the search stay put.
- Picking a brush takes up the tool that draws with it: smudge gives way to the brush, a shape tool to the vector brush. With shapes selected the tool stays, as another would let go of them, and "Apply brush" in the full library is what marks them.
- One Escape does one thing: it ends a search before it closes the picker.
- The full library is a dialog in the middle of the studio until 23 redesigns it. It no longer belongs to the bottom edge, so an edge that hides leaves it open.
- A dialog on its way out no longer holds the next stroke back, as a popover already did not.
- Vector brushes had no preview. Theirs is the engine's own outline of the stroke, scaled to fit the row; grain shows as paler ink, as an SVG export writes it.
- A wide paint brush's preview ran out of its box and was cut flat. It is now drawn narrower and bows less. The brush editor's preview changes with it.
- An eraser's tip is drawn at one width whatever its size, as 38k has it. The dot beside it says the size.
- Loading and focus states of the rows are 07.
