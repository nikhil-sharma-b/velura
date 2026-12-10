# 05: Colour

**What to build:** Colour from the bottom edge out to the full picker: swatches, the perceptual picker, hex entry, palettes, recent colours and the eyedropper state.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (keyboard focus, palette loading and save errors drawn in 21)
- [x] Swatch row opens the full picker in place
- [x] Perceptual picker and hex entry
- [x] Palettes: create, rename, add, remove
- [x] Recent colours
- [x] Eyedropper hover and pick states over art

**Design decisions that change behaviour (carry into DESIGN.md, ticket 18):**

- An eyedropper button in the picker arms a single pick; holding ⌥ still works.
- A hex value that isn't a colour yet is flagged inside the field ("Not a colour"), with no layout change.
- Palette swatches show a remove badge on hover; the palette's … menu holds Rename and Delete palette…
