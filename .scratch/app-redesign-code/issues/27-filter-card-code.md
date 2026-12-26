# 27: Filter card

**What to build:** Hue/saturation, brightness/contrast, Gaussian blur and feather share one card above the bottom edge, so the painting stays in view, with a switch to compare before and after.

**Blocked by:** 26 (layer sheet and menu), app redesign 09 (design)

**Status:** ready-for-agent

- [ ] One card, 320 wide, centred 12 above the bottom bar: title, sliders, then the Preview switch, Cancel and Apply (9a)
- [ ] Slider ranges stay as they are today
- [ ] Preview off shows the untouched pixels and keeps the settings (9c)
- [ ] With a selection the filter stays inside it and the chip reads "Within selection" (9b); feather has no chip
- [ ] Feather previews a soft band where the edge will fade (9d; today it previews nothing). This also covers the feather card in 11
- [ ] A slow preview shows "Previewing…" in place of the chip and dims Apply until it lands (9e)
- [ ] Apply is one undo step; Enter applies; Cancel, Esc or a click on the canvas puts every pixel back; the pen cannot paint the layer while the card is open
- [ ] Filters open from the layer menu and act on that layer; all four stay in the palette
- [ ] The old filter and feather dialogs are gone
