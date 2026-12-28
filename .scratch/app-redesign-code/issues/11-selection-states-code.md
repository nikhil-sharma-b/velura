# 11: Selection states code changes from the design

**What to build:** The code changes app redesign 23's design needs.

**Blocked by:** app redesign 23 (design), 28 (selection and transform bar), 31 (command palette: reasons on unavailable commands)

**Status:** ready-for-agent

- [x] The selection bar is three kinds of Tab stop: the tools (one stop), the modes (one stop), then each option field; ← → move within the tools and within the modes, Enter or Space picks; the foundations ring (2 px vermilion, 2 px gap) shows on keyboard focus; tooltips show on focus as on hover
- [x] The transform bar tabs through flip horizontally, flip vertically, snapping, Cancel and Apply with the same ring and tooltips; Enter applies and Esc cancels from anywhere in it
- [ ] Lasso while drawing: the open path in the selection outline style, a 2/4 ink dash at 60% from the pointer back to the start, a 6 px paper start dot; the bar tip reads "Let go to close"
- [ ] Polygonal lasso: placed points as 6 px paper squares with an ink line, the 2/4 dash to the pointer, and the first point as a 12 px paper circle with a 2 px vermilion ring while the pointer is within its close reach; the bar tip reads "Double-click closes"
- [x] With a selection tool in hand, held ⌥ is the subtract modifier and does not start the eyedropper (today the eyedropper takes it, so ⌥ never subtracts)
- [x] New selection crosshair (16 px ink, paper 70% halo; today the plain CSS crosshair) with a 13 px ink badge while a mode modifier is held: + (⇧), − (⌥), × (⇧⌥); the matching mode button lights (ink 8%)
- [x] Feather selection opens the shared filter card (filters 9d, 9g) with a live soft band, in place of the modal dialog
- [x] Without a selection the bar's Feather field stays in place in ink-3, not clickable, with the tooltip "Feather selection · Needs a selection" (today the option and its To layer button disappear; Copy selection to new layer stays on ⌘J and the palette)
- [ ] Deselect, Invert selection and Copy selection to new layer get an availability rule (a selection exists), as Feather selection has, so the palette lists them in ink-3 with "Needs a selection" and their keys do nothing
- [x] Placed-photo and vector-object transforms use the 7c box and handles (ink line, 8 px paper squares, vermilion when snapped) in place of the gold and coral ones

## Notes

- The feather card was done in 27. The bar's Feather field opens it (28).
- 28 also did the items ticked above it: the bars' Tab stops, ⌥, the crosshair and its badges, the dimmed Feather field and the 7c box. Left are the lasso's and polygon's marks with their tips, and the rules for Deselect, Invert and Copy to new layer.
- A rule is `unavailable`, returning the reason (31). A refused key goes to the browser unless the command has `ownsKeys`: ⌘D would open its bookmark dialog.
