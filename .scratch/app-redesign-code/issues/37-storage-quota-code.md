# 37: Storage quota

**What to build:** The library shows how much of the account's 5 GB is used, warns when it is nearly full, and stops new documents when it is.

**Blocked by:** 35 (document library grid), app redesign 12 (design)

**Status:** done: branch `app-redesign-code/storage-quota`

- [x] The server keeps each account's storage use as tiles are saved, duplicated and deleted, counting each distinct tile once per account; existing accounts are counted once when this ships
- [x] The meter sits bottom-left of the library: "1.2 GB of 5 GB used", updating without a reload (12a)
- [x] From 90% it turns vermilion: "4.7 GB of 5 GB used. Delete or export what you no longer need." (12m)
- [x] Full: "Storage full: 5 GB of 5 GB. Delete a document to make room."; New document and Duplicate are disabled with the reason, and the server refuses them too (12n)
- [x] When full, opening, renaming, exporting, deleting and syncing an existing painting still work, so no strokes are lost
- [x] Deleting a document lowers the figure at once
- [x] Tests cover counting shared tiles, duplicating, deleting and the refusal at the limit

## Notes

Decided while building it:

- 5 GB is 5 × 10⁹ bytes, and the sizes are the ones the uploading client reported (`blobs.size`).
- What counts: the tiles the documents' rows name now. Restore points, placed originals, previews and vector scenes don't. A restore point can't be dropped by hand, so counting it would take room nothing the artist does could free.
- The ledger is a new `holdings` table (one row per account and tile) with the total on `users.storageBytes`. It is counted in scheduled batches just after each change, because a flush already reads once per tile and Convex allows 4096 reads in a mutation.
- Existing accounts are counted the first time their library is opened, a document at a time; `documents.counted` marks each. Nothing has to be run by hand. Until then the meter shows the loading block.
- A flush is never refused, so an account can go past 5 GB by painting. A painting made signed out is still taken into a full account (`claimAnonymous`): it is already made, and refusing would strand it on the device.
- Deleting a document now drops its tile rows too.
- **`convex/` has to be pushed.** It adds a table, a field, an index and `storage.ts`. Against an older backend the library shows no meter and works as before.

Not in the frames, so the plainest thing: "340 MB" under 1 GB and "Less than 1 MB" under 1 MB, figures rounded down; the meter fixed on the fade at the foot of the grid, and under the message on an empty library in a short window; the words wrapping beside the bar on a phone; a tooltip on the disabled Duplicate ("Storage is full · delete a document to make room", DESIGN.md's rule for disabled items); ⌘D on a full account saying "Storage is full. Delete a document to make room." as a toast; no meter when the account won't say.

