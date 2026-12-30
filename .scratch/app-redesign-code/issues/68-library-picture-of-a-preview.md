# 68: A save during a preview puts the preview in the library picture

**What to build:** The library picture shows the painting, not a move or a filter that has not been confirmed.

**Blocked by:** 67 (leaving during an image transform)

**Status:** ready-for-agent

- [ ] A save while an image or a layer is being moved, or a filter is open, does not picture the unconfirmed change in the account
- [ ] Cancelling afterwards leaves the library picture matching the painting

## Notes

Found while building 67, by reading the code; not reproduced. An idle flush or a
hidden tab draws the preview from the GPU surfaces, which hold what is being
previewed. The structure and tiles sent are right. If the preview is then
cancelled nothing is owed, so the picture stays until the next change. 67 covers
only leaving.
