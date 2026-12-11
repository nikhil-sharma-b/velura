# 23: Selection and transform remaining states

**What to build:** The selection and transform states left out of ticket 07.

**Blocked by:** 07

**Status:** done

- [x] Keyboard focus through the contextual bar
- [x] Lasso and polygonal lasso while drawing (open path, closing point)
- [x] Subtract and intersect results, and the cursor badges for each
- [x] Feather selection dialog in this language
- [x] Commands that need a selection when there is none (disabled state in menus and the palette)
- [x] Transforming placed photos and vector objects (their handles if they differ)
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — selection & transform": 23a keyboard focus on a tool in the bar (Lasso, with its tooltip); 23b on a transform bar button (Flip horizontally, with its tooltip); 23c the lasso while drawing; 23d the polygonal lasso with the pointer on its first point; 23e the result of subtracting (hold ⌥); 23f the result of intersecting (hold ⇧⌥); 23g no selection, the bar's Feather field dimmed; 23h the palette with no selection; 23i transforming a placed photo; 23j transforming vector objects. Rows from y 3000, two to a row, as the 7x frames.
- Focus is the foundations ring (2 px vermilion, 2 px gap) round the control; the bar's 4 px padding leaves room, so the ring sits inside the bar and is never clipped. Tab order: the tools (one stop), the modes (one stop), then each option field (Feather, Tolerance, Sample); ← → move within the tools and within the modes, Enter or Space picks. The transform bar tabs through its flip and snapping buttons, Cancel and Apply; Enter applies and Esc cancels from anywhere in it. Tooltips show on focus as on hover. Flip horizontally has no shortcut in the code (H flips the view), so its tooltip has no key. (new: the code tabs through every button and option one by one.)
- Lasso while drawing (23c): the open path is the selection outline (paper line under 4/4 ink dashes); a thin straight 2/4 ink dash at 60% runs from the pointer back to the start, so it is clear what letting go will enclose; the start is a 6 px paper dot with an ink line. The bar's tip reads "Let go to close". The cursor is the lasso icon in ink.
- Polygonal lasso (23d): placed points are 6 px paper squares with an ink line, as the pen's nodes (8); the same 2/4 dash runs from the last point to the pointer. With the pointer on the first point it grows to a 12 px paper circle with a 2 px vermilion ring: the closing point. A click there, or a double-click anywhere, closes it, as the engine does; Esc cancels (the code's Cancel selection). The bar's tip reads "Double-click closes". It sits on the canvas, round a point rather than a control, with no gap, so it does not read as focus. (new: the code draws no closing point.)
- Subtract and intersect (23e, 23f): the result is drawn as one outline, never the two shapes. While ⌥ or ⇧⌥ is held, the selection crosshair carries − or × (13 px ink cursor art, as the + of 7b) and the Subtract or Intersect button lights (ink 8%), with its tooltip: "Subtract from selection · Hold ⌥", "Intersect with selection · Hold ⇧⌥". The crosshair has a paper 70% halo so it reads on dark ink. Cursors are art-level, so they are the same in both themes. With a selection tool in hand ⌥ is the subtract modifier, not the eyedropper, as the engine reads it (new: the code's held-⌥ eyedropper takes the pointer first, so ⌥ shows a dropper and never subtracts; selection tools show a plain crosshair with no badge).
- Feather selection: already drawn in this language on "Studio — filters": the shared filter card (9d) opened from the bar's Feather field (9g), with a live soft band. Nothing new to draw; the code's modal dialog, with its description and no preview, gives way to that card (app redesign code 11).
- No selection (23g, 23h): the studio has no menu bar; the commands that need a selection live in the bar and the palette. The bar's Feather field stays in place with its label and value in ink-3 and a tooltip "Feather selection · Needs a selection"; the tip reads "⌘A selects all". The redesigned bar has no To layer button: Copy selection to new layer is ⌘J and the palette. In the palette (10c's rule), Deselect, Invert selection, Copy selection to new layer and Feather selection stay listed after the commands that can run, in ink-3, with "Needs a selection" in place of the category, and can't be selected. (new: the code hides the bar's Feather option and its To layer button without a selection; the palette already keeps unavailable commands at 50% opacity, but only Feather has an availability rule, so Deselect, Invert and Copy to layer show as runnable and do nothing.) The audit flags the ink-3 labels at 2.3:1 on dark raised: disabled text, which may use ink-3.
- Placed photos and vector objects (23i, 23j) transform with the same box, handles, rotate circle, pivot, snapping and bar as painted pixels (7c): nothing differs, so nothing new is drawn for them beyond the content (new: the code draws their box in gold and coral). Corners keep proportions; ⇧ frees them, as the code does.
- Dark twins of 23a–23j are on "Studio — selection & transform (dark)" at the same positions, built from the dark 7a, 7c and 10c. The outline, crosshair, badges, points and cursors are art-level and stay as in light.
- Foundations → "Controls · Selection (ticket 23)": focus in the bar, the three cursor badges, the drawing outlines with the closing point, and the disabled Feather field and palette row, with the rules under them.
- The "Selection & transform — behaviour" notes on both pages gain points 10–14.
- Code changes are in app redesign code 11.
