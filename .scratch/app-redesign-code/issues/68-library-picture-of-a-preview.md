# 68: A save during a preview puts the preview in the library picture

**What to build:** The library picture shows the painting, not a move or a filter that has not been confirmed.

**Blocked by:** 67 (leaving during an image transform)

**Status:** done: branch `app-redesign-code/library-picture-of-a-preview`

- [x] A save while an image or a layer is being moved, or a filter is open, does not picture the unconfirmed change in the account
- [x] Cancelling afterwards leaves the library picture matching the painting

## Notes

Found while building 67, by reading the code; not reproduced. An idle flush or a
hidden tab draws the preview from the GPU surfaces, which hold what is being
previewed. The structure and tiles sent are right. If the preview is then
cancelled nothing is owed, so the picture stays until the next change. 67 covers
only leaving.

## Decisions

- Every picture that leaves the canvas (flush, share link picture, restore
  point) is drawn with the previews put back on the GPU, and they are shown
  again in the same turn. The canvas and what is under way are not changed.
- That covers a placed image, a painted layer, what a selection lifted, an open
  filter, and vector objects or nodes still being moved or drawn.
- The flush still happens during a preview. Holding it back would have delayed
  the painting itself.
- 67's cancelling of previews on leaving is gone: the pictures no longer need
  it, and the placement was already sent as picked up.
- A raster stroke still under the pen was not looked at: it is neither a move
  nor a filter.
- Tried only in the headless harness (software GPU).
