# 20: Bottom edge: brush dot, brush card and zoom

**What to build:** The artist sees the current brush, colour and size at the bottom edge, drags the brush dot to resize, and opens a small card for size, opacity and smoothing.

**Blocked by:** 19 (studio edges), app redesign 02 (design)

**Status:** ready-for-agent

- [ ] Centred row: pin, current brush, swatches, brush dot, with no sliders (2d, 4a); zoom % and fit to screen on the right
- [ ] The dot shows size and opacity. Dragging sideways on it resizes, with the canvas cursor following; [ and ] still work; tooltip "Brush settings"
- [ ] Clicking the dot opens the brush card above it (2e): Size, Opacity (Strength for smudge) and Smoothing; it closes on Esc or when a stroke starts
- [ ] Clicking a swatch paints with that colour, and the current one is marked
- [ ] Zoom % is clicked to type a value; fit to screen has its tooltip and key; pinch, ⌘ or Ctrl with scroll and the zoom keys still work
- [ ] The size, opacity, strength and smoothing quick settings and the floating view controls are gone
- [ ] The row sits in the same place for every tool, and tests that used the old sliders use the card
