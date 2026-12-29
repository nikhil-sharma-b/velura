# 54: A shared painting is soft where its preview is small

**What to build:** The painting on the share page is drawn from pixels enough for the size it hangs at, on a retina screen too.

**Blocked by:** 03

**Status:** done: branch `app-redesign-code/sharper-shared-painting`

The preview a share link serves is at most 512 px on its long side (`PREVIEW_MAX_EDGE` in `engine/store/preview.ts`). Frames 14a and 14e hang the painting up to 880 × 692, so 03 lets the preview be drawn larger than itself, up to the painting's own size, and it looks soft. The same preview is the library's thumbnail and is uploaded on every flush, so making all of them larger costs each save; a second, larger picture for shared documents, or one made when the link is, would not.

- [x] A shared painting has at least as many pixels as it is drawn with at 1440 × 900 on a 2× screen, or all of the document's own where it has fewer
- [x] Documents already shared get the sharper picture at their next sync, and keep the old one until then
- [x] Saving a document that is not shared costs what it does today

## Notes

- A second PNG, only for a shared document, that fits 1760 × 1384 (14a's 880 × 692 stage at 2×) and never passes the painting's own pixels. A painting of 512 or less has all of them in its preview and gets none.
- `documents.sharedPictureKey` holds it. A new preview that brings none drops it, so a link never serves an older painting than the preview. The sweep keeps it.
- A flush sends it where `presignImmutablePreviewUpload` gives a second slot, which it does only with a link. An unshared save uploads and encodes what it did; the action's one query now reads the link as well.
- A link with no picture is sent one without a flush, so no restore point is added: by the studio that has it open, and from the library by an engine out of sight that reads the account's copy into memory and writes nothing of the painting. If that fails (no WebGPU, tab closed), the link serves the preview until the painting is next open or synced.
- A failed upload of the larger picture does not fail the flush.
- A link's card on other sites (`og:image`) keeps to the 512 preview: several show none for a picture of a few megabytes.
- Sized for 1440 × 900 as the ticket says. A larger window, or a 3× phone with a tall painting, draws it a little past its pixels.
