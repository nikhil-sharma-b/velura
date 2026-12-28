# 34: Version history panel

**What to build:** Clicking the sync icon opens the version history, where the artist can look at an earlier version on the canvas and restore it safely.

**Blocked by:** 21 (sync icon), app redesign 11 (design)

**Status:** done: branch `app-redesign-code/version-history`

- [x] The panel, 300 wide, opens under the sync icon or from the palette; Now first, then points grouped Today, Yesterday, weekday and date (11i)
- [x] Clicking a point previews it on the canvas; painting is off, the bottom edge dims, and a top bar offers Back to now (Esc) and Restore this version (11j)
- [x] Restore asks first and saves Now as a version before it restores (11k)
- [x] Loading shows Now with placeholder rows (11l)
- [x] A point that fails to open says "Couldn't open. Try another one." on its row and the canvas stays as it was (11m)
- [x] The old version panel is gone

## Notes

- `convex/` changed and has to be pushed by the owner: a version has a `picture` and a `beforeRestore` mark, `tiles.commitFlush` takes the mark, and `versions.picture` is new. Until then ordinary syncing works as before, the rows' pictures are blank, and restoring stops at "That version could not be saved".
- The version saved before a restore is kept for the whole week. The hourly thinning would have dropped it at the next sync or two, as the restored painting is a newer version of the same hour.
- Restoring always sends the painting as it is first, even when it is already synced, so there is always a "Saved before a restore" row. With no connection nothing is restored, the version stays on the canvas and the dialog says so (27k).
- The engine refuses strokes and every command that changes the document while a version is on the canvas. Painting over a preview used to keep it. A second version loads before the first one goes, so if it fails the canvas stays on the first.
- 15's version items were built here: no versions yet, restoring, restore failed, and the two tooltips.
- The panel is 520 high for as long as there is a list or one on its way, less where the window is shorter, and hugs only its empty state.
- The top edge keeps its pin, which these frames leave out, as 33 did. While restoring, the sync icon shows that it is saving; 27j draws it saved.
- Not in the frames: turning arrows on the row being opened; a blank picture for versions from before pictures were kept; "Earlier versions could not be loaded" when the list fails; the side tools dimmed too while a version is shown, where they are pinned; "Not while an earlier version is shown" as the reason on disabled commands; the toasts for an image dropped on a version and for a restored version that did not sync; seconds on two versions of the same minute.
- 49 has what is left: looking at a version costs the redo steps there were, and leaves one that puts the version back.
