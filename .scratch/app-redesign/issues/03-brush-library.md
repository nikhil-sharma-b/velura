# 03: Brush choice and brush library

**What to build:** How an artist sees the current brush and switches brushes, raster and vector, without leaving the painting: the quick picker from the edge and the full library with categories, previews and favourites.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (loading, import errors, focus and disabled drawn in 19)
- [x] Current brush visible from the studio edge
- [x] Quick brush picker with stroke previews
- [x] Full library: categories, search, favourites, duplicate, delete
- [x] Vector brush library in the same pattern
