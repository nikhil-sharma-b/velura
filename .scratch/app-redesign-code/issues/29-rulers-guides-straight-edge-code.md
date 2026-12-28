# 29: Rulers, guides and straight-edge

**What to build:** Rulers, guides and the straight-edge take the paper look, and the edges make room for the rulers.

**Blocked by:** 19 (studio edges), app redesign 07 (design)

**Status:** done: branch `app-redesign-code/rulers-guides-straight-edge`

- [x] Rulers (⇧R) are 24 px paper bands on the top and left; while they show, the top and left edges move in by 24 so nothing hides (7e)
- [x] Dragging from a ruler makes a guide: dashed with its position while dragging, solid once placed; vermilion, 2 px on hover; ⌘' shows or hides guides
- [x] The straight-edge is a translucent paper ruler: the middle moves it, the end circles turn it, the angle shows, and a stroke that starts near it is held to it (7f)
- [x] Edge reveal still works over the rulers, and the canvas does not move when they toggle

## Notes

- Only the top and left edges step in: the bottom and right edges, and the filter card, stay where they are, as 7e draws them. Before, all four moved. The left end of the top edge also moves right, to stay in line with the tools.
- 7e numbers every 100 px and rounds what it reads there, so its fourth number says 650 at 645. The app puts each number where it is true, at the round step nearest 100 px: 160 at 62%, so 480 is followed by 640.
- Rulers and guides follow the painting's paper, not the theme. A guide stops at the rulers.
- A guide being moved is dashed with its position too. Over a ruler it goes out of sight, as letting go takes it away.
- The straight-edge is 560 × 40 at any zoom, no longer a line across the whole window. `STRAIGHT_EDGE` in `engine/geom/stroke-assist.ts` has its size and its reach.
- A stroke is held when the brush comes within 16 px of the ruler, along whichever long side is nearer; before, every stroke was held, wherever it began. The brush's side runs along the ruler, not its middle, so the mark stays clear of it, as in 7f. A stroke that starts past the ruler's ends is free; one already held may run on past them.
- The vector brush is held too. It was not before, and guides still do not hold it.
- The end circles turn the ruler about the middle of its ruled side; ⇧ steps by 15°, as before. The angle is the paper's, counted up from level: 7f reads 12° with the right end up, while a transform box (7d) counts clockwise.
- ⌘⇧L lays the ruler in the middle of the window, not of the painting, as it could now be out of sight.
