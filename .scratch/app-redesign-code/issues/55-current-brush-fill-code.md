# 55: The current brush has a fill only while its picker is open

**What to build:** The current brush on the bottom edge sits on the paper with nothing behind it, as drawn, and gains its pill while the quick picker is open.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] With the picker closed there is no fill behind the stroke (3a `2172`, 4a `11553`), in light and dark
- [ ] With the picker open it has the 64 × 28 pill, radius 14, 8% ink (3b `2223`)
- [ ] Hover and pressed still show

## Notes

Found while comparing every surface in 38. `features/studio/components/current-brush.tsx` gives the button `bg-ink/8` at all times, so every studio frame with the picker closed differs from the app.
