# 04: Smudge on layer masks

**What to build:** While the artist is painting a layer's mask, the Smudge tool smears the mask instead of the layer's paint. Dragging across a mask's edge softens or pushes that edge, so what the mask shows and hides can be blended by hand. The layer's own pixels are untouched. This works for the mask of any layer that can have one painted, a vector layer's included, since the mask is pixels whatever the layer holds.

**Blocked by:** 01: Smudge smears paint

**Status:** done

- [x] With a mask being painted, a smudge stroke changes the mask and leaves the layer's own pixels identical, read back through the engine facade
- [x] Dragging from a revealed area into a hidden one carries the revealed value along the stroke, and the reverse
- [x] The picture updates as the stroke moves, showing the layer through the smudged mask
- [x] One undo restores the mask to how it was before the stroke
- [x] While painting the mask of a vector layer, smudge works on the mask and the "holds shapes" notice is not shown
- [x] When the artist stops painting the mask, smudge goes back to the layer's paint
- [x] The smudged mask survives a reload
- [x] If tickets 02 and 03 have landed, size, strength, pressure and the selection apply to a mask smudge as they do to a paint smudge
