# 58: Tiles read after opening count as a change

**What to build:** Opening a painting changes nothing: a tile that loads in the background is not sent as the artist's work.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/background-tiles-read-as-a-change`

A tile loaded after the canvas is shown is recorded in history (`recordUpload`), whose `onCommit` in `engine/index.ts` marks the document unsynced while it is still loading. It then flushes with nothing changed, which adds a restore point, bumps `updatedAt` and so moves the painting to the front of the library.

Seen in app redesign code 54, in an engine whose view did not hold the whole painting. The studio fits the painting on open, so there it needs a canvas opened with part of the painting out of view, as Restart canvas while zoomed in would be. That was not reproduced.

- [x] A painting opened with tiles out of view, in step with the account, is fully synced once they are in, and no flush follows
- [x] A stroke painted while tiles are still loading is still sent once they are all in

## Notes

- Tiles read from storage go into history by `recordRead`, which moves the tile index and tells `onRead`, not `onCommit`: no local save, no change counted, no flush. A layer's emptiness and thumbnail still hear of them.
- A flush already owed (this device ahead of the account, or a preview never landed) is still sent once they are all in, as before.
- A stroke on tiles already in is kept and sent. One on a tile still on its way in is lost when the tile arrives, with or without this change: 60.
