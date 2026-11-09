# 23: Colour

**What to build:** The artist chooses colours from a picker that behaves perceptually, so moving a slider changes the colour by the amount the eye expects. Hex values can be typed to match a colour specified elsewhere. Colours can be saved to a palette to hold a piece to a deliberate scheme, and recently used colours stay to hand.

**Blocked by:** 10

**Status:** ready-for-agent

- [ ] A perceptual colour picker, with hue, saturation and lightness behaving as the eye expects
- [ ] Hex entry and display, round-tripping exactly
- [ ] Colours convert correctly between the picker's space and the engine's linear working space
- [ ] Save colours to a named palette; reorder and remove them
- [ ] Recently used colours are tracked automatically
- [ ] Palettes persist across sessions and machines
- [ ] The picker is reachable without covering the area being painted
