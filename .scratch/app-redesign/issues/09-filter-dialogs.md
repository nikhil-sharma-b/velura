# 09: Filter dialogs

**What to build:** Hue/saturation, brightness/contrast, Gaussian blur and feather as one dialog pattern that keeps the painting visible while previewing.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (focus, hover, disabled and loading drawn here; the rest drawn in 25)
- [x] One dialog pattern used by all four
- [x] Live preview on and off
- [x] Apply and cancel, and the limited-to-selection state

## Design decisions

- Page "Studio — filters": 9a hue/saturation, 9b brightness/contrast within a selection (slider focused), 9c blur with preview off and Apply hovered, 9d feather selection, 9e a slow blur still previewing. Behaviour note at x 3080.
- One filter card (foundations, Controls): 320 wide, centred 12 above the bottom bar (78 above the edge), title, sliders, then Preview switch, Cancel, Apply. Same card for feather.
- Ranges are the code's (`engine/filters/filter.ts`, `feather-dialog.tsx`).
- New against the code: a Preview switch (filters always preview today), a feather preview band (feather previews nothing today), a "Previewing…" state, and Enter to apply.
- "Within selection" chip when a selection limits the filter; feather has none, since it is always about the selection.
- Opening: filters from a new layer menu (right-click a row, or its …) → Filters submenu (9f); feather from the Feather field in the selection bar (9g); all four stay in the command palette. The layer menu is new (the code has none) and is on the foundations page.
