# 13: Filter card states code changes from the design

**What to build:** The code changes app redesign 25's design needs.

**Blocked by:** app redesign 25 (design), and the 09 filter card in code (one card for the three filters and feather, with the Preview switch and the "Within selection" chip): where that isn't built yet, build these states with it

**Status:** ready-for-agent

- [ ] One filter availability function returns why a layer can't take a filter, used by the layer menu, the palette and `beginFilter` alike (today `isPaintable` in `studio-commands.ts` is a yes/no and `beginFilter` repeats it in the engine): a group ("Group"), a vector layer ("Vector"), a placed image ("Image"), locked ("Locked"), hidden ("Hidden", new: today a hidden layer can be filtered), nothing painted ("Empty", new: today `beginFilter` silently does nothing; `LayerSummary` needs an occupancy flag from the engine's `occupiedTiles`, which only the engine knows)
- [ ] The layer menu's Filters item stays in place when the layer can't take a filter: label ink-3, the reason in ink-2 in place of ›, no hover fill, no submenu; hover or keyboard focus shows a tooltip with what is wrong · what to do ("Sky is a group · pick a layer in it", "Branches is locked · unlock to filter", "Wash is hidden · show it to filter", "Shapes is a vector layer · rasterise to filter", "Photo is a placed image · filter a painted layer", "Nothing on Glow yet · paint first", each with the layer's name)
- [ ] The palette shows unavailable filters in ink-3 with the same reason in place of the category, not selectable (today they are dimmed to 50% with no reason)
- [ ] When the device is lost with a filter open, the engine keeps the open filter's settings, the card shows "Preview stopped" (13 Medium, vermilion-ink) and "The graphics card reset, so the layer is back as it was. The preview returns with the canvas." (12, ink-2) under the title, growing upward, and Apply is disabled at 40%; after recovery the filter begins again on the reloaded layer and previews the kept settings; a failed recovery closes the card (today the dialog stays open over a released renderer)
- [ ] The engine's open filter says whether the selection overlaps the layer's pixels (today it learns only when `applyFilter` gets no region back); with a selection that holds none of the layer's pixels the chip reads "Empty selection" with the tooltip "None of <layer> is in the selection · nothing will change", and Apply is disabled at 40% (today Apply does nothing and closes)
- [ ] Keyboard focus on the sliders, Preview switch, Cancel and Apply shows the foundations ring (2 px vermilion, 2 px gap); Enter applies from anywhere in the card but Cancel, where it cancels (the dialog already traps focus and wraps; Space on the switch is native)
