# 22: Quick brush picker

**What to build:** The artist clicks the current brush at the bottom edge and switches brushes from a short list with stroke previews, without leaving the painting.

**Blocked by:** 20 (bottom edge), app redesign 03 and 38 (design)

**Status:** ready-for-agent

- [ ] The bottom edge shows the current brush (3a); clicking it opens the picker above it (3b), and nothing on the edge moves
- [ ] Rows show the brush name and a preview drawn by the brush's own engine; the current brush is marked with the brush tokens
- [ ] Picking a brush switches to it and closes the picker; Esc or a stroke closes it too
- [ ] "All brushes…" opens the full library (today's until 23)
- [ ] On a vector layer the picker lists vector brushes
- [ ] With the eraser in hand the edge shows its tip, and the picker offers Solid and Pressure (38k)
- [ ] The brush popovers 19 moved to the bottom edge (`brush-chooser.tsx`) are gone
