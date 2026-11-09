# 07: Selection, transform and guides

**What to build:** Selection tools (rectangle, ellipse, lasso, magic wand, add/subtract modes), the selection outline, transform handles with snapping, rulers, guides and the straight-edge assist.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Each selection tool and its mode switches
- [ ] Selection outline readable over light and dark art
- [ ] Transform handles: move, scale, rotate, flip, with snap indicators
- [ ] Rulers, guides and straight-edge states
