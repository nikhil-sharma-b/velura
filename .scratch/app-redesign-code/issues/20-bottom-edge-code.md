# 20: Bottom edge: brush dot, brush card and zoom

**What to build:** The artist sees the current brush, colour and size at the bottom edge, drags the brush dot to resize, and opens a small card for size, opacity, smoothing and what the tool in hand needs.

**Blocked by:** 19 (studio edges), app redesign 02 and 38 (design)

**Status:** done: branch `app-redesign-code/bottom-edge`

- [x] Centred row: pin, current brush, swatches, brush dot, with no sliders (2d, 4a); zoom % and fit to screen on the right
- [x] The dot shows size and opacity. Dragging sideways on it resizes, with the canvas cursor following; [ and ] still work; tooltip "Brush settings"
- [x] Clicking the dot opens the brush card above it (2e): Size, Opacity (Strength for smudge) and Smoothing; it closes on Esc or when a stroke starts
- [x] Wet brushes add Brush load (Clean or Dirty), Clean brush, Clean after each stroke and Sample (38h); Clean brush is disabled when clean, and its tooltip says undo leaves the load as it is
- [x] Smudge adds Sample (38i); Sample hides while painting a mask
- [x] The vector brush adds Start and End taper, 0–50%, disabled with the reason for a pressure brush (38j)
- [x] The eraser on a vector layer adds Erases: Pixels or Shapes, and E still swaps them (38l)
- [x] The last row, "Edit brush…", closes the card and opens the brush editor (today's until 24); it is disabled with the reason for the eraser and the vector brush
- [x] The card grows upward from its fixed bottom edge, so the edge row never moves
- [x] What 19 left in their place is gone: the load, sample and Brush editor buttons at the bottom left (`quick-settings.tsx`; the pen button there goes with 32), the taper in the top bar (`tool-options.tsx`) and the second press on the eraser that swaps pixels and shapes (`left-edge.tsx`)
- [x] Clicking a swatch paints with that colour, and the current one is marked
- [x] Zoom % is clicked to type a value; fit to screen has its tooltip and key; pinch, ⌘ or Ctrl with scroll and the zoom keys still work
- [x] The size popover on the dot (`brush-dot.tsx`) and the opacity, strength and smoothing quick settings are gone
- [x] The row sits in the same place for every tool, and tests that used the old sliders use the card

## Notes

- E never swapped pixels and shapes before; only a second press on the button did. The key does now, and the button only takes the eraser up.
- With a vector tool in hand the dot, its card and [ and ] set the outline width (Size for the vector brush). The keys used to size the paint brush, which was out of sight. With the outline off there is no width, so the drag and the keys do nothing.
- While the dot is dragged, a ring at the true size stands in the middle of the canvas, whichever tool is in hand. The two-ring brush cursor is 21's.
- "Edit brush…" is disabled for the other vector tools too, as "Vector tool", and an open brush editor steps aside for every tool that has no use for it, as it did for the eraser.
- A press on the canvas sets a number still being typed before the stroke begins, and Esc drops it. Both are in the shared number field, so they hold for the zoom, the brush editor and the filters too. It also has the Foundations look there now.
- The pen's button is the last one at the bottom left, until 32.
