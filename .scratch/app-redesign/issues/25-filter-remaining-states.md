# 25: Filter card, remaining states

**What to build:** The filter card states ticket 09 left undrawn.

**Blocked by:** 09

**Status:** done

- [x] Filter opened on a layer it can't run on (group, locked, hidden): disabled command and its tooltip
- [x] Preview failed (GPU lost mid-preview): message in the card, Apply disabled, pixels restored
- [x] Empty selection: the chip and what the filter does
- [x] 1280-wide frame check
- [x] Keyboard focus on the Preview switch, Cancel and Apply
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — filters": 25a Filters disabled on a group, 25b on a locked layer, 25c on a hidden layer (each with Filters hovered and its tooltip); 25d preview failed; 25e empty selection (chip hovered); 25f the 1280-wide check; 25g–25i keyboard focus on the Preview switch, Cancel and Apply. Rows from y 4000, two to a row, as the 9x frames.
- Can't run (25a–c): Filters stays in the layer menu, disabled (shown, never hidden): label ink-3, the reason in ink-2 in place of › ("Group", "Locked", "Hidden"), no hover fill, no submenu. Hover or keyboard focus shows a tooltip to the left of the row, where the submenu would open, saying what is wrong · what to do: "Sky is a group · pick a layer in it", "Branches is locked · unlock to filter", "Wash is hidden · show it to filter". The code's other blocks get the same treatment, not drawn: a vector layer ("Vector"; "Shapes is a vector layer · rasterise to filter", Rasterise layer exists), a placed image ("Image"; "Photo is a placed image · filter a painted layer"), nothing painted yet ("Empty"; "Nothing on Glow yet · paint first"). They reuse 25a's drawn pattern, so they get no frames of their own. The palette lists the three filters in ink-3 with the same reason in place of the category, as 10c (drawn there). Other menu items follow the code's availability (a group dims Move, scale or rotate, both flips and Clear layer; a locked layer dims Clear layer). (new: the code dims unavailable filters in the palette at 50% with no reason, does nothing when opened on an empty layer, and filters hidden layers; hidden is now a block because the artist can't see what they're changing.)
- Preview failed (25d): a filter's preview is never saved, so when the graphics card resets the engine's recovery reloads the layer from the saved tiles and the pixels are back as they were. The card stays with its settings: under the title, "Preview stopped" (13 Medium, vermilion-ink) and "The graphics card reset, so the layer is back as it was. The preview returns with the canvas." (12, ink-2); the card grows upward from its fixed bottom edge, so nothing else moves. Apply is at 40% (as "Previewing…", 9e; the card's dimmed Apply is 40% throughout); Cancel and Esc still close. When the canvas is back the preview redraws by itself with the kept settings and Apply returns; if the restart fails, the GPU-lost screen (15k) takes over and the card closes. (new: today the dialog stays open over a released renderer.)
- Empty selection (25e): when the selection holds none of the layer's pixels the chip reads "Empty selection"; hovering it shows "None of Sun is in the selection · nothing will change". The filter changes nothing (it never reaches outside the selection), the canvas shows no change, and Apply is at 40%. Changing the selection means Cancel first, as any other command closes the card. (new: the code says nothing; Apply closes the card and records nothing.)
- 1280 (25f): the card is the same 320 wide, centred, 22 above the bottom edge; with the layer sheet pinned (320, inset 28) there are 132 between them, so no layout changes and no other 1280 frames are needed.
- Focus (25g–i): the foundations ring (2 px vermilion, 2 px gap) round the Preview switch (radius 13), Cancel and Apply (radius 10), one at a time; the card's 16 padding leaves room, so it is never clipped. Tab runs sliders → Preview → Cancel → Apply and wraps while the card is open; Space toggles the switch; Enter applies from anywhere except Cancel, where it cancels. Behaviour rule 7 is amended to say so. (new: the dialog already traps focus and wraps, and Space on the switch is native; the ring and Enter-to-apply are new.)
- Dark twins of 25a–25i are on "Studio — filters (dark)" at the same positions, built from the dark 9a, 9b and 9f. The painting, canvas marks and edge chrome stay as in light; the card, menu, sheet and their tooltips take the dark tokens.
- Foundations → "Controls · Filters (ticket 25)": the disabled menu item with its reason and tooltip, the preview-stopped message with Apply disabled, the empty-selection chip and tooltip, and the three focus rings, with the rules under them. DESIGN.md's menu entry gains the disabled-item rule.
- The "Filter card — how it behaves" notes on both pages gain points 8–12.
- Code changes are in app redesign code 13.
