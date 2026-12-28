# 11: Selection states code changes from the design

**What to build:** The code changes app redesign 23's design needs.

**Blocked by:** app redesign 23 (design), 28 (selection and transform bar), 31 (command palette: reasons on unavailable commands)

**Status:** done: branch `app-redesign-code/selection-states`

- [x] The selection bar is three kinds of Tab stop: the tools (one stop), the modes (one stop), then each option field; ← → move within the tools and within the modes, Enter or Space picks; the foundations ring (2 px vermilion, 2 px gap) shows on keyboard focus; tooltips show on focus as on hover
- [x] The transform bar tabs through flip horizontally, flip vertically, snapping, Cancel and Apply with the same ring and tooltips; Enter applies and Esc cancels from anywhere in it
- [x] Lasso while drawing: the open path in the selection outline style, a 2/4 ink dash at 60% from the pointer back to the start, a 6 px paper start dot; the bar tip reads "Let go to close"
- [x] Polygonal lasso: placed points as 6 px paper squares with an ink line, the 2/4 dash to the pointer, and the first point as a 12 px paper circle with a 2 px vermilion ring while the pointer is within its close reach; the bar tip reads "Double-click closes"
- [x] With a selection tool in hand, held ⌥ is the subtract modifier and does not start the eyedropper (today the eyedropper takes it, so ⌥ never subtracts)
- [x] New selection crosshair (16 px ink, paper 70% halo; today the plain CSS crosshair) with a 13 px ink badge while a mode modifier is held: + (⇧), − (⌥), × (⇧⌥); the matching mode button lights (ink 8%)
- [x] Feather selection opens the shared filter card (filters 9d, 9g) with a live soft band, in place of the modal dialog
- [x] Without a selection the bar's Feather field stays in place in ink-3, not clickable, with the tooltip "Feather selection · Needs a selection" (today the option and its To layer button disappear; Copy selection to new layer stays on ⌘J and the palette)
- [x] Deselect, Invert selection and Copy selection to new layer get an availability rule (a selection exists), as Feather selection has, so the palette lists them in ink-3 with "Needs a selection" and their keys do nothing
- [x] Placed-photo and vector-object transforms use the 7c box and handles (ink line, 8 px paper squares, vermilion when snapped) in place of the gold and coral ones

## Notes

- The feather card was done in 27. The bar's Feather field opens it (28).
- 28 also did the items ticked above it: the bars' Tab stops, ⌥, the crosshair and its badges, the dimmed Feather field and the 7c box. Left are the lasso's and polygon's marks with their tips, and the rules for Deselect, Invert and Copy to new layer.
- A rule is `unavailable`, returning the reason (31). A refused key goes to the browser unless the command has `ownsKeys`: ⌘D would open its bookmark dialog.
- While a lasso is drawn the canvas no longer previews the closed shape. The engine hands its path to the host (`observeLasso`), which draws it in `lasso-path.tsx`. The selection it adds to, subtracts from or intersects stays outlined; one it replaces goes at the third point.
- The first point rings only from three points on, when a click there does close. The dash then goes to that point, not the pointer.
- The close reach is 8 CSS px now, not 8 device px. At twice the density it was 4, inside the 12 px ring.
- Feather stays dimmed while a first selection is drawn (23g's rule). 23c and 23d draw it undimmed, as it is when there was a selection.
- Deselect also runs with nodes or objects held by a vector tool, which it lets go of first, as before.
- ⌘D, ⇧⌘I and ⌘J have `ownsKeys`: with nothing selected they do nothing, and don't reach the browser.
- The palette's count says "4 need a selection" when that is all that is missing (23h), else "not available right now" (10c). "select" finds 39 commands in the app, so there it reads as 10c.
