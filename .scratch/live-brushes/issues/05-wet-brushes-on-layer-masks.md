# 05: Wet brushes on layer masks

**What to build:** While a layer's mask is being painted, a wet brush works on the mask. A mask is a surface like any other, its coverage in alpha, so the same pass lays the mask's paint value and drags what the mask hides and shows along the stroke. The layer under the mask is not touched. This follows what smudge already does on masks.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [03](03-wet-strokes-follow-selections-tips-and-dynamics.md)

**Status:** done

- [x] While a mask is being painted, a wet stroke changes the mask alone; the layer's pixels read back identical
- [x] The stroke lays the mask's paint value as a dry brush does, and drags coverage along the stroke
- [x] A selection clips a wet stroke on a mask as it does on a layer
- [x] Undo, redo and cancel work for a wet stroke on a mask
- [x] The masked layer's picture updates as the stroke is drawn
- [x] A browser spec covers it through the engine facade

**Not in this ticket, by decision:** wet brushes on vector layers, which stay refused, including on a vector layer's mask if dry brushes are refused there.
