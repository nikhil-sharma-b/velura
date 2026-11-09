# 01: Selection transform lifts the selection after a cancel or undo

**What to build:** With a selection active, the transform command always lifts just the selected pixels into the floating buffer, even immediately after a cancelled layer transform or an undo. Strokes painted since the last transform appear in the preview, and nothing outside the lifted region disappears while the session is open. A selection that covers no painted pixels is a clear no-op (nothing to transform) rather than silently becoming a whole-layer transform.

Found in browser QA of v2 (ticket 14): cancel a layer transform with Escape, draw a rectangle selection over painted pixels, press the transform shortcut. The handles wrap the whole layer's old content, the selection is ignored, and strokes painted since are hidden during the preview. Pressing Escape and the shortcut again then works. Not timing-related. Likely cause: the layer's cached content bounds are stale after a cancel or undo, so the selection appears to cover nothing and the session falls back to the whole layer.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Transform with a selection lifts only the selection after a cancelled layer transform
- [ ] Transform with a selection lifts only the selection after undoing a transform
- [ ] Strokes painted after the last transform are visible in the preview and included in what is lifted
- [ ] A selection over empty pixels does not start a whole-layer transform
- [ ] Facade test reproducing cancel → select → transform, asserting the lifted bounds equal the selection bounds
