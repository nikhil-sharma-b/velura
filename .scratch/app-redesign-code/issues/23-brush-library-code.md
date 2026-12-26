# 23: Full brush library, raster and vector

**What to build:** One library for raster and vector brushes, with sets, search, favourites, card menus and imports that explain what went wrong.

**Blocked by:** 22 (quick brush picker), app redesign 03 and 35 (design)

**Status:** ready-for-agent

- [ ] One sheet with a Raster/Vector switch (3c, 3d): sets on the left (Favourites, Built-in, Imported, your own, New set…) with counts, brush cards with stroke previews on the right
- [ ] Search spans every set; while searching, set rows are dimmed and disabled and the highlight comes back when it clears (35h); no results as 3e
- [ ] Card menu: Add to Favourites and Duplicate for a built-in brush (3f); also Rename, Move to set… and Delete… for your own (3g); Delete asks first
- [ ] New set… expands in place. Add set is disabled for a blank or built-in name, with the reason under the field (35f–g)
- [ ] "Adapt Krita presets to watercolour" sits below New set… in both libraries, is disabled during an import and keeps its value (35d–e)
- [ ] Import failures leave the brush list unchanged: every rejected file with its reason when all fail (35a), "Those files could not be imported." when the import throws (35b), and the recovery line for "A .kpp must be a PNG." (35c)
- [ ] Raster and vector libraries share the same cards, sets, menu and search instead of two separate builds
- [ ] Existing sets, favourites and imported brushes are still there afterwards
