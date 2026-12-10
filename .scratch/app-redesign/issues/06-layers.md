# 06: Layers, expanded

**What to build:** The right-edge layer thumbnails opened up into full layer control: rename, reorder, visibility, opacity, blend mode, lock, groups, masks, clipping and delete confirmation.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (keyboard focus, drop into group, thumbnails loading, empty layer, vector and photo rows drawn in 22)
- [x] Collapsed (thumbnails) and expanded states
- [x] Drag to reorder, with drop indicator
- [x] Opacity, blend mode, lock, visibility
- [x] Groups with nested layers, masks, clipping
- [x] Delete and clear-layer confirmation

**Design decisions that change behaviour (carry into DESIGN.md, ticket 18):**

- The expanded sheet replaces the right-edge thumbnails in place and follows the right edge's pin.
- Lock shows only on hover or when locked, with its space kept so the eye never moves.
- Blend modes are grouped with dividers (Normal, darken, lighten, contrast, difference, colour).
- The footer has an Add mask button (not confirmed in the code yet).
