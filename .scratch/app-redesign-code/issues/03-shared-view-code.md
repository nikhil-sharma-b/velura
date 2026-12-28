# 03: Shared view code changes from the design

**What to build:** The code changes app redesign 14's design needs.

**Blocked by:** app redesign 14 (design), 01 (the logo), 18 (shared controls)

**Status:** done: branch `app-redesign-code/shared-view`

- [x] `shareLinks.publicView` also returns the document name and the preview's width and height
- [x] Share page rebuilt as designed: paper ground, the logo (01), the painting contained in a fixed stage, and a wall label beside it (under it on phone) with the accent mark, name, "Shared from Velura", size · view only, and "Open Velura →"
- [x] Loading block at the painting's size, and bars in the label, until the image arrives
- [x] Image failure shows the illustration, "Couldn't load this painting.", "Check your connection and try again." and Try again (40 high on phone), with "Trying…" while it retries

## Notes

- `publicView` returns the painting's `width` and `height`, not the preview's: 14e's label reads "2480 × 3508", and a preview is never past 512 px. The preview has the same shape.
- The painting is contained in the stage up to the document's own pixels, so a 512 px preview is drawn larger than itself, as 14a needs. A sharper one is ticket 54.
- Under 1024 wide the page takes the phone layout. The phone stage is what is left above the label's 252 px, so it is 520 high at 844.
- "Trying…" is the shared button's busy state, in ink-2 and 110 wide as on Foundations. 14k draws the button 103 wide with its contents 4 px to the left; "same width" won.
- The loading block in dark is #262420, as 14f's dark twin draws it, not the hairline twin.
- The server has the name and size at once, but the label shows bars until the picture lands, as 14f draws. The name is still in the page, for screen readers.
- `tests/harness/share.html` mounts the view for the browser tests: the app's page asks its deployment from the server, where a test cannot answer.
