# 25: Colour picker and eyedropper

**What to build:** Clicking the current swatch opens the full picker in place, with hex entry, recent colours, palettes and a one-shot eyedropper.

**Blocked by:** 20 (bottom edge), app redesign 05 (design)

**Status:** done: branch `app-redesign-code/colour-picker`

- [x] The picker opens above the swatches, 16 above the edge (5a), and nothing on the edge moves; Esc or a click on the canvas closes it
- [x] Hue and saturation wheel drawn at the lightness below it, and a lightness ramp through the current hue; both knobs stay inside their tracks
- [x] Hex applies as soon as it is a colour; until then the field reads "Not a colour" inside itself, and leaving it restores the last good colour (5b)
- [x] The eyedropper button arms one pick, as the left edge's does since 19 (tooltip "Eyedropper · Hold ⌥"); holding ⌥ still works
- [x] Loupe over the art: the sampled colour on top, the current one below, the hex pill 8 px under the lens; on a pick both halves take the new colour for a moment and the bottom-edge swatch updates (5e, 5f)
- [x] Recent: one row, newest first
- [x] Palettes: + starts one from the current colour with its name open for typing, the dashed + adds the current colour, hovering a swatch shows its ring and remove badge (5c). The … menu is in 09
- [x] Empty Recent and Palettes each say how they fill (5d); existing palettes are still there afterwards

## Notes

- Decided where the frames draw nothing: the picker hides while the eyedropper is armed and is back after the pick or Esc; with more palettes than fit, only their list scrolls (the whole picker as well in a window under about 670 high); Recent takes only colours painted with, not ones chosen in the picker; a pen or finger aims with the loupe and picks as it lifts, while a mouse picks as it is pressed.
- A press on the canvas closes the picker and still paints, as it does for the brush card. The picker, the brush card and the brush picker stand in the same place, so opening one closes the others, and all go with the edge.
- Esc closes the picker before the brush editor's sheet, wherever the focus is. In the hex field it first drops text that is not a colour yet, as the number fields do.
- A pick with ⌥ held leaves the picker open. The key shows no loupe where it does not pick: with the selection, node and object tools, and in the middle of a stroke. Let go of before a pen or finger lifts, it picks nothing.
- The engine takes every pick, armed or held (`takeEyedropper`), so a second finger still pinches and picks nothing, a palm does not take over from an aiming pen, and the eyedropper bound to another key picks too, where it used to paint.
- While the eyedropper is armed, Esc puts it down before anything else, and a click on the current swatch puts it down and shows the picker.
- Recent shows the newest 8, which is one row. 12 are still kept, so nothing stored is lost.
- Each palette's trash button stands where the … menu will be, until 09. A failed change is still a line at the top of the picker, also until 09.
- Palette colours can still be dragged to another place in their row, though no frame draws it.
- The hex goes over the lens by the bottom of the window, and stays inside its sides.
- The wheel keeps the code's own orientation, red to the right; 5a's drawing is turned from it.
- The "#" and the empty lines are ink-2 in light too: ink-3 is under 4.5:1, which `design-tokens.test.ts` holds text to.
- The loupe reads one pixel at a time through `peekColor`, only while the eyedropper is up and never during a stroke.
