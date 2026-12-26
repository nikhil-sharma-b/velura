# 07: Brush library states code changes from the design

**What to build:** The code changes app redesign 19's design needs.

**Blocked by:** app redesign 19 (design), 23 (full brush library)

**Status:** ready-for-agent

- [ ] Stroke previews not drawn yet show the placeholder stroke (hairline S-curve, 6 px on library cards, 4 px in quick picker rows) in the preview's own box; the drawn preview fades in over it in 120 ms, so no card or row changes size
- [ ] Set counts and own sets still loading show hairline bars (10 high, radius 5) in their slots; built-in names show at once
- [ ] Import report moves to the design's card at the bottom of the sets column (paper-raised, hairline, radius 10), scrolling inside when long, dismissed with X or Esc
- [ ] Importing: the Import icon shows the spinner, is disabled, and its tooltip reads "Import brush · Wait for this import to finish"; the report reads "Importing N files…" with the file names
- [ ] Failed and partly imported reports as 19g–19i: Warning in vermilion-ink, "Couldn't import <file>" (or "Couldn't import N files"), "N imported, M failed", "Came in" and "Didn't come in" sections, the reader's reason, a what-to-do line for wrong type and unreadable files, and Choose other files…; "Not carried over:" lines join with commas on one line; a thrown import reads "Those files could not be imported."
- [ ] Keyboard focus shows the foundations ring outside cards, set rows, the Raster/Vector switch, search, card menu items and quick picker rows; a focused card shows its star and More
- [ ] Move to set… is disabled with "No other set" when the brush's set is the only set of your own
