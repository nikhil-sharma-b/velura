# 13: Canvas navigation

**What to build:** The artist moves around the canvas freely: panning and zooming to work on detail and judge the whole, rotating so strokes can be drawn at whatever angle the wrist prefers, and flipping horizontally to check the composition with fresh eyes. Fit-to-window returns to an overview in one action.

None of this affects the artwork — a rotated or flipped view exports exactly as it was painted.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Pan and zoom by gesture, wheel and keyboard, with sensible zoom limits
- [ ] Rotate the canvas continuously, snapping near cardinal angles
- [ ] Flip the view horizontally and back
- [ ] Fit to window in one action, and reset the view to default
- [ ] View state never affects stored pixels or exported output
- [ ] Painting is correct at any zoom, rotation and flip: the mark lands under the pen
- [ ] Rotation and flip are verified not to alter exported output
