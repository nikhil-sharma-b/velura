# 27: Filter card

**What to build:** Hue/saturation, brightness/contrast, Gaussian blur and feather share one card above the bottom edge, so the painting stays in view, with a switch to compare before and after.

**Blocked by:** 26 (layer sheet and menu), app redesign 09 (design)

**Status:** done: branch `app-redesign-code/filter-card`

- [x] One card, 320 wide, centred 12 above the bottom bar: title, sliders, then the Preview switch, Cancel and Apply (9a)
- [x] Slider ranges stay as they are today
- [x] Preview off shows the untouched pixels and keeps the settings (9c)
- [x] With a selection the filter stays inside it and the chip reads "Within selection" (9b); feather has no chip
- [x] Feather previews a soft band where the edge will fade (9d; today it previews nothing). This also covers the feather card in 11
- [x] A slow preview shows "Previewing…" in place of the chip and dims Apply until it lands (9e)
- [x] Apply is one undo step; Enter applies; Cancel, Esc or a click on the canvas puts every pixel back; the pen cannot paint the layer while the card is open
- [x] Filters open from the layer menu and act on that layer; all four stay in the palette
- [x] The old filter and feather dialogs are gone

## Notes

- The card is 78 above the edge at every height, as 9a and the note on the page say; 9b and 9c are drawn a pixel or two higher.
- It is a dialog under a clear overlay, as before, so a press anywhere outside it cancels, the layer sheet and the bottom edge included.
- While it is up the bottom edge stays, in place of whatever that edge had open. A layer sheet that is not pinned goes as the pen leaves it.
- Tab goes past the numbers beside the sliders (rule 7 names no such stop). A click still types in them, and Enter there sets the number and applies.
- Hue, saturation, lightness, brightness and contrast read with a sign, "+12" and "−12".
- Apply with the preview off applies the settings (9c).
- Previews are drawn one at a time and only the latest waits. "Previewing…" shows once one has taken 200 ms, so a quick one doesn't flicker.
- The feather's band is in the painting's pixels, as the feather is, so it grows and shrinks with the zoom: sumi ink at 12% in both themes, half as strong at the radius either side of the edge. It is on the screen only.
- Fixed on the way: the layer sheet closing cancelled the filter opened from its own menu.
- The Feather field in the selection bar (9g) is 28's. Until then the button in today's bar opens the card.
- Left to 13: reasons in the palette, "Preview stopped" and "Empty selection". Done here from 11 and 13: see the ticks there.
