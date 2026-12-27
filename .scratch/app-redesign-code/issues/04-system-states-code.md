# 04: System states code changes from the design

**What to build:** The code changes app redesign 15's design needs.

**Blocked by:** app redesign 15 (design), 01 (the logo), 18 (shared controls), 21 (sync icon)

**Status:** ready-for-agent

- [ ] Unsupported browser page when WebGPU or an adapter is missing: the logo, the illustration, "This browser can't run Velura's brushes.", what is missing, the browsers that work, and a fixed-width Copy link that turns to "Link copied" for 2 s
- [ ] GPU device loss keeps the last frame under the paper veil with "The canvas stopped drawing." and Restart canvas ("Restarting…" with a spinner while it asks for a new device and replays); a second failure offers Reload page
- [ ] Opening a document draws the visible area first: paper and title at once with the spinner in the sync slot and undo, redo and share at ink-3, the thumbnail blurred 24, the visible area sharp, then the rest in the background with the percent in the tooltip; painting is allowed once the visible area is sharp
- [ ] Opening failure shows "Couldn't open <name>." with Try again and Back to library
- [ ] Offline: CloudSlash in the sync slot, painting saves to the device, the Share & export button stays enabled and only its card's Create link disables with the reason (app redesign 27d supersedes 15q's "Share needs a connection"); back online syncs (CloudArrowUp) and returns to CloudCheck
- [ ] Sync failure: CloudWarning in vermilion-ink, top edge stays revealed until the pointer has hovered the sync icon, click or Enter retries, top-bar icon chip states from Foundations; a repeat failure says the changes are safe on the device

## Notes

- 13 leaves the last frame on the canvas when the device is lost (`release(true)` in `recoverDevice`) and carries the selection over. With a filter open the studio stays up behind its card (`standing` in `canvas-host.tsx`); without one, the starting page still covers it.
