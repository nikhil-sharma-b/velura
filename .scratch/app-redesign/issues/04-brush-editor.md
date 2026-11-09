# 04: Brush editor

**What to build:** The full brush editor: tip shape and hardness, grain and scale, accumulation mode, and the modulator graph (input → parameter through an editable curve) with a live stroke preview.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Tabs or sections for tip, grain, rendering, dynamics
- [ ] Curve editor for each modulator
- [ ] Live preview updates as values change
- [ ] Save, save as new, reset
