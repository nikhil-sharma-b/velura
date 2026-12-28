# 54: A shared painting is soft where its preview is small

**What to build:** The painting on the share page is drawn from pixels enough for the size it hangs at, on a retina screen too.

**Blocked by:** 03

**Status:** ready-for-agent

The preview a share link serves is at most 512 px on its long side (`PREVIEW_MAX_EDGE` in `engine/store/preview.ts`). Frames 14a and 14e hang the painting up to 880 × 692, so 03 lets the preview be drawn larger than itself, up to the painting's own size, and it looks soft. The same preview is the library's thumbnail and is uploaded on every flush, so making all of them larger costs each save; a second, larger picture for shared documents, or one made when the link is, would not.

- [ ] A shared painting has at least as many pixels as it is drawn with at 1440 × 900 on a 2× screen, or all of the document's own where it has fewer
- [ ] Documents already shared get the sharper picture at their next sync, and keep the old one until then
- [ ] Saving a document that is not shared costs what it does today
