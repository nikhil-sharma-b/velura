# 06: Move, scale and rotate a placed image after placing it

**What to build:** An artist drops a reference onto the canvas, sees it land in the wrong place or at the wrong size, and moves, scales, rotates or flips it into position — as many times as they like, without the picture degrading.

Placing an image currently decides everything at the moment of the drop: it is centred, scaled to fit if it is larger than the canvas, and then it is pixels like any other. The first thing most people want after a drop is to nudge it, and there is nothing to nudge with. This is the feature that makes placed images feel like part of the artwork rather than a one-shot import.

The care is in not degrading the picture. Resampling pixels that were already resampled loses detail at every step, so a photo nudged and scaled a dozen times ends up visibly softer than the file that was dropped. The placement the artist is adjusting should stay a description of where the picture sits — a position, a size, a rotation — with the pixels produced from the original each time it settles, rather than each adjustment being applied to the result of the last one. That means a placed image has to keep the picture it came from, which it does not today, and that has consequences for what a saved document holds and how large it is. Those consequences are the substance of this ticket.

A transform is only offered for a layer that is still an image layer. Once an artist converts one into a paintable layer (see 05), its pixels are theirs and have been marked; there is no original to re-render from, so the transform is no longer on offer. Converting after transforming is the ordinary path and must work.

Interaction shape is open, but it should match what artists expect from a transform elsewhere: a handled box on the canvas, with the keyboard for fine nudges, and a way to commit or cancel.

**Blocked by:** None (can start immediately)

**Status:** done except sync verification (519d8e1, 27463d2, 470b203, 12d8527)

- [x] A placed image can be moved, scaled, rotated and flipped after it has been placed
- [x] Repeated adjustments do not accumulate softening: the result matches what a single adjustment from the original would have produced
- [x] Scaling a photo up past its own resolution is allowed, and reports itself honestly rather than pretending to detail it does not have
- [x] A transform is one step of undo, and undo restores the previous placement rather than the previous pixels
- [ ] The placement survives saving and reopening, on this device and through sync, and the document's size on disk stays defensible
  - Pending sync verification: saving and reopening on this device is verified in the browser, and originals are kept as their own compressed file bytes. The sync half (asset upload/download through Convex presigned R2 URLs, and the orphan sweep collecting unreferenced originals) is implemented and unit-tested against fakes only; it has not been run against a live Convex deployment and R2 bucket. Also open: nothing prunes an orphaned original from local OPFS after a layer is converted to paint.
- [x] Transforming is not offered for a layer that was converted to a paintable layer, and converting after a transform keeps the transformed result
- [x] The layer's mask, opacity, blend mode and clipping behave as before while a transform is in progress and after it commits
- [x] A transform can be cancelled and leaves the picture exactly as it was
