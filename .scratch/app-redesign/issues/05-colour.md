# 05: Colour

**What to build:** Colour from the bottom edge out to the full picker: swatches, the perceptual picker, hex entry, palettes, recent colours and the eyedropper state.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Swatch row opens the full picker in place
- [ ] Perceptual picker and hex entry
- [ ] Palettes: create, rename, add, remove
- [ ] Recent colours
- [ ] Eyedropper hover and pick states over art
