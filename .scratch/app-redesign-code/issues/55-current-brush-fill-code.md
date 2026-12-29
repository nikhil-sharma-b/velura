# 55: The current brush has a fill only while its picker is open

**What to build:** The current brush on the bottom edge sits on the paper with nothing behind it, as drawn, and gains its pill while the quick picker is open.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/current-brush-fill`

- [x] With the picker closed there is no fill behind the stroke (3a `2172`, 4a `11553`), in light and dark
- [x] With the picker open it has the 64 × 28 pill, radius 14, 8% ink (3b `2223`)
- [x] Hover and pressed still show

## Notes

Found while comparing every surface in 38. `features/studio/components/current-brush.tsx` gives the button `bg-ink/8` at all times, so every studio frame with the picker closed differs from the app.

No frame draws the button under the hand, so it takes the overlay every control does: ink 6% hovered, 10% pressed. Open, the pill stays at the drawn 8% with the pointer resting on it, and still goes to 10% while pressed.

Comparing 3a and 3b also found the whole centre row, and so the quick picker, 2 px right of the frames: the bottom pin's 24 px box was centred, not its 16 px icon. Fixed; the current brush is at x 594 and the picker at 482.
