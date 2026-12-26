# 22: Layers remaining states

**What to build:** The layer sheet states left out of ticket 06, in the same sheet.

**Blocked by:** 06

**Status:** done

- [x] Keyboard focus on rows, eye, lock, blend and footer buttons, using the foundations focus ring
- [x] Drag over the middle of a group: the group highlights and the row drops inside
- [x] Thumbnails loading, and a layer with nothing on it yet
- [x] Vector layer and placed-photo rows (their badges and the photo's "Paint on" warning)
- [x] Painting the mask: how the row shows the mask is the target
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — layers": 22a keyboard focus on a row, 22b on a row's eye (with its tooltip), 22c on a row's lock (with its tooltip), 22d on the blend mode field, 22e on a footer button (Add mask, with its tooltip); 22f a drag over the middle of a group; 22g thumbnails loading; 22h a new layer with nothing on it yet; 22i a vector layer row; 22j a placed photo row with its menu; 22k a stroke on the placed photo and its warning; 22l painting the mask. Rows from y 3000, two to a row, as the 6x frames.
- Focus is the foundations ring (2 px vermilion, 2 px gap) outside the control, never clipped. A row runs edge to edge in the sheet, where an outside ring would be cut by the sheet's edge, so its ring is drawn 2 px inside the row (radius 8).
- Tab order: header (pin, collapse), the list, the focused row's lock and eye, blend, opacity, then the footer. The list is one Tab stop: ↑ ↓ move between rows, → opens a group and ← closes it (or moves to its group), Enter makes the layer active, F2 renames (6e), Shift+F10 or the context key opens the row's menu (9f). (new: the code tabs to every row's select button, eye, lock and action; the buttons already have the 2 px ring with a 2 px gap, the row's select button has a 1 px ring.)
- The lock shows while it has focus, as on hover, so the keyboard reaches a control it can see (22c). Eye, lock and footer buttons show their tooltips on keyboard focus as on hover: Hide Glow, Lock Glow, Add mask. The blend field needs no tooltip: its label is in it.
- Drop inside (22f): over the middle of a group row the group fills vermilion 10% with a 1 px vermilion line, radius 8, inset 4, and its meta line says "Drop to move inside" in vermilion-ink; no drop line is drawn, so the two can't be confused. The row lands at the top of the group. A closed group opens after the pointer rests on its middle for 600 ms. It is a drop target, not focus, so it has a fill and a 1 px line rather than the 2 px ring. (new: the code draws a 2 px inset ring, a primary 15% fill and a "Move into group" tag.)
- Thumbnails loading (22g): names, blend, opacity, eyes and locks show at once (they come with the document); each thumbnail is a hairline tile, still, no shimmer, until it is drawn, then the picture fades in over 120 ms. The group's folder tile is an icon and shows at once. Nothing moves when they land.
- Nothing on it yet (22h): the thumbnail is a 1 px dashed ink-2 outline (3/3) with nothing in it, as the code does (ink-2, not ink-3: the outline is the only mark of the state, so it needs 3:1); its preview says "Layer 7 — empty". A new layer goes above the active one and becomes active. Clear stays disabled until there is something to clear.
- Kind badges (22i–22k): a 16 px badge on the thumbnail's bottom-right corner (paper-raised, hairline, icon 12 px ink-2, 4 px over the corner; added to Foundations → Icons as the one place a 12 px icon is used): PenNib for a vector layer, the footer's Add vector layer icon (new: the code uses BezierCurve), and Image for a placed photo, the footer's Place an image icon (new: the code has no photo badge). The meta line starts with the kind: "Vector · Normal · 100%", "Photo · Normal · 100%". A vector layer's thumbnail is its shapes on light paper in both themes (art is never recoloured).
- A placed photo's row keeps the same lock and eye as every row (new: the code adds Move, scale or rotate and Paint on buttons to the row). Both live in the row's menu (9f): Move, scale or rotate ⌘T, and "Paint on it (changes the photo)" in place of Clear layer, which a photo has nothing to clear for (22j). Filters is disabled there, with "Image" in place of › (25's rule: a placed image can't take a filter).
- Painting on a placed photo (22k): a stroke on the photo is refused and a toast says so, in the foundations toast (paper-raised, hairline, radius 12, dialog shadow, centred, 28 above the bottom edge) with the Image icon in ink-2: "Reference photo is a placed photo. Paint on it and your marks change the photo. A mask hides parts without changing it." The code's words, kept. Two outline buttons: Add mask (new: the code offers only Paint on it, though its words name the mask) and Paint on it. It stays 12 s, as the code's does: a toast with an action stays long enough to reach it (the foundations 4 s is for toasts without one). Vermilion-ink on the drop-inside fill is 4.6:1 light, 5.1:1 dark.
- Painting the mask (22l): the mask thumbnail gets a 2 px vermilion ring with no gap, so it doesn't read as focus; the meta line says "Painting the mask" in vermilion-ink in place of blend and opacity; the footer's mask button is on (ink 8%, as an active tool) with the tooltip "Paint the layer", which turns it off. The layer's own thumbnail stays as it is. (new: the code rings the mask thumbnail, 2 px, and its Layer properties button reads Paint mask whether or not the mask is being painted, so nothing names the state.)
- Dark twins of 22a–22l are on "Studio — layers (dark)" at the same positions, built with the dark tokens. Tooltips over the dark sheet invert (ink 90%, paper label). The audit's contrast findings are the hidden Wash row's ink-3 text (hidden-layer text may use ink-3) and the menu shortcut hints inherited from 9f (#8A8378, the foundations tool-tip hint colour, 3.6:1), which ticket 36 owns.
- Foundations → "Controls · Layers (ticket 22)": the focused row, eye, lock and footer button, every thumbnail state, the drop-inside row and the photo toast, with the rules under them.
- The "Layers — behaviour" notes on both pages gain points 11–15.
- Code changes are in app redesign code 10.
