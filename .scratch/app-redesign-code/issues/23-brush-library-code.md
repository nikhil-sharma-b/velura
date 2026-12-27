# 23: Full brush library, raster and vector

**What to build:** One library for raster and vector brushes, with sets, search, favourites, card menus and imports that explain what went wrong.

**Blocked by:** 22 (quick brush picker), app redesign 03 and 35 (design)

**Status:** done: branch `app-redesign-code/brush-library`

- [x] One sheet with a Raster/Vector switch (3c, 3d): sets on the left (Favourites, Built-in, Imported, your own, New set…) with counts, brush cards with stroke previews on the right
- [x] Search spans every set; while searching, set rows are dimmed and disabled and the highlight comes back when it clears (35h); no results as 3e
- [x] Card menu: Add to Favourites and Duplicate for a built-in brush (3f); also Rename, Move to set… and Delete… for your own (3g); Delete asks first
- [x] New set… expands in place. Add set is disabled for a blank or built-in name, with the reason under the field (35f–g)
- [x] "Adapt Krita presets to watercolour" sits below New set… in both libraries, is disabled during an import and keeps its value (35d–e)
- [x] Import failures leave the brush list unchanged: every rejected file with its reason when all fail (35a), "Those files could not be imported." when the import throws (35b), and the recovery line for "A .kpp must be a PNG." (35c)
- [x] Raster and vector libraries share the same cards, sets, menu and search instead of two separate builds
- [x] Existing sets, favourites and imported brushes are still there afterwards

## Notes

- Favourites did not exist. They are now kept for both kinds of brush: on the account in a table of their own (`brushFavourites`), and in this browser when signed out. A shipped brush can be one too.
- Vector brushes had no sets. They now have a set and a place in it, as raster brushes do. One saved before is in "My brushes", in the order it was in.
- The Convex schema and functions have changed, so they have to be deployed with the app. Every new field is optional and no row needs rewriting.
- A set is still a name on its brushes. A new one with nothing in it lasts until the library closes, and the empty set says so.
- Built-in is one set: the shipped sets (Wet, Fluid, Krita's, Calligraphy, Pattern, Scatter) are headings inside it. Imported is listed once it holds a brush, or while files are coming in (19p).
- The library opens on the set of the brush in the hand, scrolled to it. Picking a brush closes it; Duplicate keeps it open on the copy.
- One Escape does one thing: it ends a rename, then the new set, the search and the report, and closes the library last.
- The vector library's old buttons are gone. New is Duplicate and then Edit…, which only an own vector brush's menu has. Save and Save as new belong to the editor (24).
- "Make pattern brush", "Make scatter brush" and "Apply brush" are in a bar under the cards, there only while shapes are selected. The frames do not draw it.
- Also beyond the frames: a button that clears the search, the credits for the shipped textures, and what an empty set says.
- Strokes are drawn as their cards come into sight. In a production build the first opening went from 70 ms to 33 ms.
- Signing in carries raster favourites over. Vector brushes were never carried over, and still are not: 41.
- Tips with several frames lost all but the first when signing in, because the frame count was not passed on. Fixed here.
- The import report and the other states of 07 that are not about loading were built here, and are ticked there.
