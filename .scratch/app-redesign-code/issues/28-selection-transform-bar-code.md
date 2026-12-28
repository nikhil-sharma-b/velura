# 28: Selection and transform bar

**What to build:** Selection tools, their modes and options, and transform share one bar at the top centre that never moves its buttons.

**Blocked by:** 19 (studio edges), app redesign 07 (design)

**Status:** done: branch `app-redesign-code/selection-transform-bar`

- [x] Picking a selection tool shows the bar, 636 wide: the five tools (M, ⇧M, L, ⇧L, W), the four modes, then the tool's options (7a); switching tools moves nothing
- [x] Holding ⇧, ⌥ or ⇧⌥ lights the matching mode button
- [x] Magic wand adds Tolerance and Sample (Active layer or All layers) (7b)
- [x] The Feather field in the bar opens feather (9g)
- [x] The selection outline is a 1 px paper line under 4/4 ink dashes, readable on light and dark art
- [x] Transform uses the same bar: size and angle, flip horizontally, flip vertically, snapping (⌘;), Cancel (Esc), Apply (Enter); 8 px paper handles with an ink line, a rotate circle above the top edge, the pivot at the centre (7c)
- [x] A handle snapped to a guide or the canvas edge turns vermilion; rotating shows the angle by the cursor and ⇧ steps by 15° (7d)
- [x] The bar ends in the quiet tip with the tool's modifier keys, each key in a small keycap with the action beside it (⇧ Add, ⌥ Subtract), left out when the bar is full
- [x] The selection tools and settings 19 left in a bar at the top centre (`tool-bar.tsx`, `tool-options.tsx`) and the transform bar above the bottom edge are gone

## Notes

- A mode can be picked as well as held. The engine keeps the picked one (`setSelectionMode`) until another is picked or the studio is reopened; held keys go before it, and a shape under way keeps the mode it was begun in.
- "Feather 0 px" is how far the selection in hand was last softened, carried through moving, inverting and transforming it. The card still opens at the radius used last.
- One bar at a time: a transform box's bar takes the place of the tool's. `tool-bar.tsx` and `tool-options.tsx` hold only the vector tools and the Shape setting now, until 30.
- At 1280 the bar is at the same height as at 1440 (the design is the same at both). To keep the top edge clear of it, a long title is cut short while a bar is up, and "Saved on this device" goes between 1280 and 1440; "Sign in to keep it" stays. Under 1280 the bar drops below the top edge's controls, as before.
- Only the ends of an edge that lies on the snapped line turn vermilion (7c), and the middle handle of one while it is being dragged. They stay so after the drag until the box leaves the line. The line runs across the whole window.
- The ants still march. The dashes run along the edge now, not across the screen.
- Enter in the size and angle fields sets the number; anywhere else on the box or bar it applies, except on Cancel. Tab passes the fields by.
- Tooltips are centred under their control, 10 below the bar. 7a and 9g draw theirs a little to the right, 23a under the control.
- ⇧ in a keycap is the filled arrow of the shared `Kbd` (18), where the frames draw an outline.
- The wand, lasso and polygon cursors have no halo, as drawn, so they are hard to see over dark paint.
- Not drawn, so the plainest thing: Tolerance opens a slider and Sample a menu; tooltips for Replace selection, Snapping, Cancel and Apply; a photo's resolution is a tooltip over the size; the cursor's badge also shows for a picked mode; a window too narrow for the bar scrolls it and drops the tip.
- X, Y and the quarter turn went with the old transform bar: 45.
- A lifted selection drag lands before the next command or drag, as strokes and shapes do. It used to wait for a frame, so on a slow machine a filter opened at once worked on the whole layer (found through CI).
