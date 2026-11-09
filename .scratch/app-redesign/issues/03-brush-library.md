# 03: Brush choice and brush library

**What to build:** How an artist sees the current brush and switches brushes, raster and vector, without leaving the painting: the quick picker from the edge and the full library with categories, previews and favourites.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Current brush visible from the studio edge
- [ ] Quick brush picker with stroke previews
- [ ] Full library: categories, search, favourites, duplicate, delete
- [ ] Vector brush library in the same pattern
