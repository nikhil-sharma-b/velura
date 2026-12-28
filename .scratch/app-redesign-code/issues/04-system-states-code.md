# 04: System states code changes from the design

**What to build:** The code changes app redesign 15's design needs.

**Blocked by:** app redesign 15 (design), 01 (the logo), 18 (shared controls), 21 (sync icon)

**Status:** done: branch `app-redesign-code/system-states`

- [x] Unsupported browser page when WebGPU or an adapter is missing: the logo, the illustration, "This browser can't run Velura's brushes.", what is missing, the browsers that work, and a fixed-width Copy link that turns to "Link copied" for 2 s
- [x] GPU device loss keeps the last frame under the paper veil with "The canvas stopped drawing." and Restart canvas ("Restarting…" with a spinner while it asks for a new device and replays); a second failure offers Reload page
- [x] Opening a document draws the visible area first: paper and title at once with the spinner in the sync slot and undo, redo and share at ink-3, the thumbnail blurred 24, the visible area sharp, then the rest in the background with the percent in the tooltip; painting is allowed once the visible area is sharp
- [x] Opening failure shows "Couldn't open <name>." with Try again and Back to library
- [x] Offline: CloudSlash in the sync slot, painting saves to the device, the Share & export button stays enabled and only its card's Create link disables with the reason (app redesign 27d supersedes 15q's "Share needs a connection"); back online syncs (CloudArrowUp) and returns to CloudCheck
- [x] Sync failure: CloudWarning in vermilion-ink, top edge stays revealed until the pointer has hovered the sync icon, click or Enter retries, top-bar icon chip states from Foundations; a repeat failure says the changes are safe on the device

## Notes

- 13 leaves the last frame on the canvas when the device is lost (`release(true)` in `recoverDevice`) and carries the selection over. With a filter open the studio stays up behind its card (`standing` in `canvas-host.tsx`); without one, the starting page still covers it.
- The studio fits a painting whole in the window as it opens, so all of it is in view and is loaded before painting is allowed (`initialize` with `frame`). The background load and its percent run when only part of it shows, as after a restart close in. A large painting therefore takes longer to be paintable than it did, and no longer shows empty edges filling in.
- A newer frame wins over a 15 one: the saved tooltip is 27m's "Version history · Saved to your account", not 15s's words alone, and the Share & export tooltip stands as 27l places it, not as 15q does.
- The sync tooltip is away while the icon is pressed (15v) and back once it is, so it says "Syncing…" and then how it went (15x, 15y).
- With a filter open a lost device still restarts by itself (25d). A device lost before anything was drawn shows "Couldn't open".
- A studio with no account has no sync slot, so the loading spinner stands after the pin.
- A document this device has no copy of, opened with the account out of reach, now fails to open. It used to open blank.
- Undo and redo are drawn at ink-3 while loading and the palette says why, but their keys still undo.
