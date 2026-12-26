# 25: Colour picker and eyedropper

**What to build:** Clicking the current swatch opens the full picker in place, with hex entry, recent colours, palettes and a one-shot eyedropper.

**Blocked by:** 20 (bottom edge), app redesign 05 (design)

**Status:** ready-for-agent

- [ ] The picker opens above the swatches, 16 above the edge (5a), and nothing on the edge moves; Esc or a click on the canvas closes it
- [ ] Hue and saturation wheel drawn at the lightness below it, and a lightness ramp through the current hue; both knobs stay inside their tracks
- [ ] Hex applies as soon as it is a colour; until then the field reads "Not a colour" inside itself, and leaving it restores the last good colour (5b)
- [ ] The eyedropper button arms one pick, as the left edge's does since 19 (tooltip "Eyedropper · Hold ⌥"); holding ⌥ still works
- [ ] Loupe over the art: the sampled colour on top, the current one below, the hex pill 8 px under the lens; on a pick both halves take the new colour for a moment and the bottom-edge swatch updates (5e, 5f)
- [ ] Recent: one row, newest first
- [ ] Palettes: + starts one from the current colour with its name open for typing, the dashed + adds the current colour, hovering a swatch shows its ring and remove badge (5c). The … menu is in 09
- [ ] Empty Recent and Palettes each say how they fill (5d); existing palettes are still there afterwards
