# 28: Selection and transform bar

**What to build:** Selection tools, their modes and options, and transform share one bar at the top centre that never moves its buttons.

**Blocked by:** 19 (studio edges), app redesign 07 (design)

**Status:** ready-for-agent

- [ ] Picking a selection tool shows the bar, 636 wide: the five tools (M, ⇧M, L, ⇧L, W), the four modes, then the tool's options (7a); switching tools moves nothing
- [ ] Holding ⇧, ⌥ or ⇧⌥ lights the matching mode button
- [ ] Magic wand adds Tolerance and Sample (Active layer or All layers) (7b)
- [ ] The Feather field in the bar opens feather (9g)
- [ ] The selection outline is a 1 px paper line under 4/4 ink dashes, readable on light and dark art
- [ ] Transform uses the same bar: size and angle, flip horizontally, flip vertically, snapping (⌘;), Cancel (Esc), Apply (Enter); 8 px paper handles with an ink line, a rotate circle above the top edge, the pivot at the centre (7c)
- [ ] A handle snapped to a guide or the canvas edge turns vermilion; rotating shows the angle by the cursor and ⇧ steps by 15° (7d)
- [ ] The bar ends in the quiet tip with the tool's modifier keys, each key in a small keycap with the action beside it (⇧ Add, ⌥ Subtract), left out when the bar is full
- [ ] The selection tools and settings 19 left in a bar at the top centre (`tool-bar.tsx`, `tool-options.tsx`) and the transform bar above the bottom edge are gone
