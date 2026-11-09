# 03: Wet strokes follow selections, tips and dynamics

**What to build:** A wet brush handles like a brush and respects what every stroke respects. Its size, angle, roundness and flow dynamics reach each wet dab, so pressure can thin the mark or lighten the load along a stroke. A multi-frame tip gives each dab the frame the brush would have drawn. A selection limits what a wet stroke writes and not what it reads, so paint beside the selection is dragged in and a soft edge takes its share. A vector layer refuses a wet brush with the notice raster brushes already give. Scatter and colour jitter are not applied: a wet brush with either set draws as if they were absent.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md)

**Status:** done

- [x] Pen pressure mapped to size or flow changes a wet stroke along its length as it does a dry one; pixels read back through the engine facade show it
- [x] Angle and roundness dynamics turn and squash the wet dab
- [x] Dab spacing follows the dab's radius as dynamics change it, and is never under a pixel
- [x] A device with no force sensor runs at the brush's settings
- [x] A multi-frame tip gives each dab the frame the brush would have drawn, under every frame-selection mode
- [x] Inside a selection, nothing outside it changes, paint from outside is dragged in, and a feathered edge takes a proportional share
- [x] On a vector layer, pressing shows the existing notice and draws nothing
- [x] A wet brush with scatter or colour jitter set draws without them and does not fail
- [x] Undo, redo and cancel still behave as in 02 with a selection active

**Not in this ticket, by decision:** scatter and colour jitter on wet brushes ([12](12-scatter-on-wet-brushes.md), [13](13-colour-jitter-on-wet-brushes.md)); the pickup dynamics target (04).
