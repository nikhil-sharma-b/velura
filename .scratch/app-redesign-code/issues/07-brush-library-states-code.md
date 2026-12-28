# 07: Brush library states code changes from the design

**What to build:** The code changes app redesign 19's design needs.

**Blocked by:** app redesign 19 (design), 23 (full brush library)

**Status:** done: branch `app-redesign-code/brush-library-states`

- [x] Stroke previews not drawn yet show the placeholder stroke (hairline S-curve, 6 px on library cards, 4 px in quick picker rows) in the preview's own box; the drawn preview fades in over it in 120 ms, so no card or row changes size
- [x] Set counts and own sets still loading show hairline bars (10 high, radius 5) in their slots; built-in names show at once
- [x] Import report moves to the design's card at the bottom of the sets column (paper-raised, hairline, radius 10), scrolling inside when long, dismissed with X or Esc
- [x] Importing: the Import icon shows the spinner, is disabled, and its tooltip reads "Import brush · Wait for this import to finish"; the report reads "Importing N files…" with the file names
- [x] Failed and partly imported reports as 19g–19i: Warning in vermilion-ink, "Couldn't import <file>" (or "Couldn't import N files"), "N imported, M failed", "Came in" and "Didn't come in" sections, the reader's reason, a what-to-do line for wrong type and unreadable files, and Choose other files…; "Not carried over:" lines join with commas on one line; a thrown import reads "Those files could not be imported."
- [x] Keyboard focus shows the foundations ring outside cards, set rows, the Raster/Vector switch, search, card menu items and quick picker rows; a focused card shows its star and More
- [x] Move to set… is disabled with "No other set" when the brush's set is the only set of your own

## Notes

- The ticked items about imports, focus and Move to set… came with the library itself (23). What was left was loading.
- The placeholder is the frames' own path, one for a card and one for a picker row. It takes `brush/preview`, and `brush/preview-active` on the current brush and under the hand. It fades out as the stroke fades in, as 19c shows nothing behind a drawn stroke.
- Picker rows now draw their stroke once in sight, as cards already did. A stroke drawn before is there at once the next time, with no placeholder.
- Every count waits, Built-in's too, as 19b draws it. The sentence "Fetching your brushes…" is now only for a screen reader.
- The browser remembers whether Imported was listed and how many sets of your own there were (`velura.set-shape.paint` and `.vector`, counts only, kept for brushes read from an account), as the colour picker does for palettes. A first visit holds 19b's places: Imported and one set. An account without them sees New set… move up, that once.
- 3d lists Imported at 0, and 19p leaves it out. 23 lists it once it holds a brush, and that is unchanged. The vector library holds no place for it, as only paint brushes are imported.
- Not in the frames: until the brushes are read, an empty Favourites and a search with no match say nothing, rather than that there is nothing. The picker's menu of sets lists only the sets it knows.
- Brushes kept in this browser are never waited for, so the bars are only seen signed in. The studio harness has brushes that land when a test says so (`tests/harness/fake-brushes.ts`).
