# 04: Brush editor

**What to build:** The full brush editor: tip shape and hardness, grain and scale, accumulation mode, and the modulator graph (input → parameter through an editable curve) with a live stroke preview.

**Blocked by:** 03

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (Scatter and Colour tabs, tab and button hover/focus, and loading moved to 20)
- [x] Tabs or sections for tip, grain, rendering, dynamics
- [x] Curve editor for each modulator
- [x] Live preview updates as values change
- [x] Save, save as new, reset

**Design decisions that change behaviour (carry into DESIGN.md, ticket 18):**

- Dynamics mappings: one open at a time, the rest fold to a row with a curve thumbnail (the code shows all open).
- Curve editor: arrow keys nudge the focused point (the code only has Delete).
- Reset to saved is an icon button with a tooltip in the footer.
