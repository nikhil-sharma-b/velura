# 13: Filter card states code changes from the design

**What to build:** The code changes app redesign 25's design needs.

**Blocked by:** app redesign 25 (design), 27 (filter card), 31 (command palette: reasons on unavailable commands)

**Status:** done: branch `app-redesign-code/filter-states`

- [x] One filter availability function returns why a layer can't take a filter, used by the layer menu, the palette and `beginFilter` alike (today `isPaintable` in `studio-commands.ts` is a yes/no and `beginFilter` repeats it in the engine): a group ("Group"), a vector layer ("Vector"), a placed image ("Image"), locked ("Locked"), hidden ("Hidden", new: today a hidden layer can be filtered), nothing painted ("Empty", new: today `beginFilter` silently does nothing; `LayerSummary` needs an occupancy flag from the engine's `occupiedTiles`, which only the engine knows)
- [x] The layer menu's Filters item stays in place when the layer can't take a filter: label ink-3, the reason in ink-2 in place of ›, no hover fill, no submenu; hover or keyboard focus shows a tooltip with what is wrong · what to do ("Sky is a group · pick a layer in it", "Branches is locked · unlock to filter", "Wash is hidden · show it to filter", "Shapes is a vector layer · rasterise to filter", "Photo is a placed image · filter a painted layer", "Nothing on Glow yet · paint first", each with the layer's name)
- [x] The palette shows unavailable filters in ink-3 with the reason as a phrase in place of the category ("Sky is a group", "Branches is locked", "Wash is hidden", "Shapes is a vector layer", "Photo is a placed image", "Nothing on Glow yet"), not selectable (today they are dimmed to 50% with no reason)
- [x] When the device is lost with a filter open, the engine keeps the open filter's settings, the card shows "Preview stopped" (13 Medium, vermilion-ink) and "The graphics card reset, so the layer is back as it was. The preview returns with the canvas." (12, ink-2) under the title, growing upward, and Apply is disabled (hairline fill, ink-3 label); after recovery the filter begins again on the reloaded layer and previews the kept settings; a failed recovery closes the card (today the dialog stays open over a released renderer)
- [x] The engine's open filter says whether the selection overlaps the layer's pixels (today it learns only when `applyFilter` gets no region back); with a selection that holds none of the layer's pixels the chip reads "Empty selection" in vermilion-ink, is a Tab stop before the sliders (only in this state) and shows the tooltip "None of <layer> is in the selection · nothing will change" on hover or focus, and Apply is disabled the same way (today Apply does nothing and closes)
- [x] The layer row whose menu is open has a 1 px ink-2 outline (radius 8, 2 px inside the row), with no fill unless it is the active row; on a group the menu says "Duplicate group" and "Delete group"
- [x] The card sits centred, 12 above the bottom bar (78 above the edge)
- [x] Keyboard focus on the sliders, Preview switch, Cancel and Apply shows the foundations ring (2 px vermilion, 2 px gap); Enter applies from anywhere in the card but Cancel, where it cancels (the dialog already traps focus and wraps; Space on the switch is native)

## Notes

- The menu and its row were done in 26, the card's place and its keys in 27. The menu's reasons come from `filterRefusal` in `features/studio/lib/filter-refusal.ts`, for the palette and `beginFilter` to share. The tooltip has two tones and no "·", as 25a draws it.
- 31 made `filterRefusal` the filters' rule in the palette, so all its phrases show there but "Nothing on Glow yet", which still needs the occupancy flag.
- `filterRefusal` is now the engine's (`engine/filters/refusal.ts`), and the menu, the palette and `beginFilter` all go by it. A raster layer's summary says `empty`: nothing recorded, nothing still loading and nothing wet. The menu's Clear layer goes by it too.
- `OpenFilter` has `reach` ("layer", "selection" or "nothing"), found once as the filter opens, to the pixel, and `stopped`.
- With an empty selection no filter previews anything. A blur would have brought in paint from just outside, and the tooltip says nothing will change.
- The painting's last frame and the bottom edge stay behind "Preview stopped", as 25d draws them. The frame is the one last drawn, so it still shows the preview until the canvas is back. Cancelled before then, the page for a starting canvas shows, until 04.
- The selection now outlives a lost device, filter or not. Without it the filter would have come back on the whole layer.
- The dark 25e has the tooltip partly behind the card. It is drawn over it, as in the light one and as DESIGN.md says of tooltips.
- The tooltip is in the painting's colours, as drawn: the card's clear overlay no longer counts as dimming the page.
- Fixed on the way: a filter opened while a large layer was still loading would have been kept without the tiles to come. It now waits for them.
- A layer hidden only by its group can still be filtered: no frame has words for it.
- The selection's ants wait for the GPU to finish their last frame. On a slow one they piled up, which failed the feather test on a slow CI runner.
