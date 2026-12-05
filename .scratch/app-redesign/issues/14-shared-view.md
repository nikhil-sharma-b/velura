# 14: Shared view page

**What to build:** The read-only page someone sees when they open a share link: the rendered image, the title, and a quiet way into Velura.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [x] Image view at desktop and phone widths
- [x] Loading state

## Design decisions

- Page "Share — view": 14a default, 14b Open Velura hovered, 14c pressed, 14d keyboard focus, 14e portrait painting with a long title, 14f loading, 14g image failed, 14h Try again hovered, 14i pressed, 14j keyboard focus, 14k trying again, 14l phone default, 14m phone portrait with a long title, 14n phone loading, 14o phone image failed, 14p phone Open Velura pressed. Behaviour note at x 6160.
- Wall label: the painting contained on the left, a label column on the right, its bottom level with the painting's: vermilion accent mark, the name at 32 Medium, "Shared from Velura", size and "view only", a hairline, "Open Velura →". No mat or shadow: the empty-paper look stays. On phone the label sits under the painting.
- Header, stage and label slots are fixed, so no state moves anything. At 1280 only the stage narrows, so there is no 1280 frame.
- No empty state (a blank painting is blank paper) and no icon-only controls. Revoked or unknown links belong to 16.
- The title and loading size are new data; code changes are in app redesign code 03.
- Foundations → "Controls · Shared view (ticket 14)": Open Velura (text button with ArrowRight) and Try again states, shared painting, its loading block and bars, wall label rules.
