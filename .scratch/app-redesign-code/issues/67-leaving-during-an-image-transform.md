# 67: Leaving during an image transform sends a placement the pixels do not have

**What to build:** Leaving the canvas with a placed image's transform still open leaves the account with the image where its pixels are.

**Blocked by:** 66 (work done just before leaving)

**Status:** done: branch `app-redesign-code/leaving-during-an-image-transform`

- [x] After leaving mid-transform, the placement in the account is the one the image was picked up at, as on this device

## Notes

Found while building 66, and there before it. In the headless harness: place an
image, save, `beginImageTransform`, `adjustImageTransform` 50 px to the right,
`dispose()`. The account's structure names the new placement, while its tiles are
of the old one. `structureForSave` in `engine/index.ts` puts the placement back
only while `imageTransform` is set, and `dispose` clears it before anything is
sent. It takes something owed to the account to be sent at all.

## Decisions

- A transform still open is cancelled, not committed, as the canvas is left, and
  the picture is drawn back before the last picture for the library is made.
- That happens after the commands under way, so a `commitImageTransform` still
  waiting behind a wand click is kept. It was dropped before, with the new
  placement sent and the old pixels.
- A painted layer still being moved and a filter still open are put back the
  same way: their previews were in the picture sent.
- A lost graphics device now closes an open transform. Its preview went with the
  device, and cancelling it later would have thrown in `dispose`.
- Tried only in the headless harness (software GPU).
- A save made while the canvas stays open can still picture a preview: 68.
