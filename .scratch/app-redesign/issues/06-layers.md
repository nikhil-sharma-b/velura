# 06: Layers, expanded

**What to build:** The right-edge layer thumbnails opened up into full layer control: rename, reorder, visibility, opacity, blend mode, lock, groups, masks, clipping and delete confirmation.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Collapsed (thumbnails) and expanded states
- [ ] Drag to reorder, with drop indicator
- [ ] Opacity, blend mode, lock, visibility
- [ ] Groups with nested layers, masks, clipping
- [ ] Delete and clear-layer confirmation
