# 67: Leaving during an image transform sends a placement the pixels do not have

**What to build:** Leaving the canvas with a placed image's transform still open leaves the account with the image where its pixels are.

**Blocked by:** 66 (work done just before leaving)

**Status:** ready-for-agent

- [ ] After leaving mid-transform, the placement in the account is the one the image was picked up at, as on this device

## Notes

Found while building 66, and there before it. In the headless harness: place an
image, save, `beginImageTransform`, `adjustImageTransform` 50 px to the right,
`dispose()`. The account's structure names the new placement, while its tiles are
of the old one. `structureForSave` in `engine/index.ts` puts the placement back
only while `imageTransform` is set, and `dispose` clears it before anything is
sent. It takes something owed to the account to be sent at all.
