# 37: Storage quota

**What to build:** The library shows how much of the account's 5 GB is used, warns when it is nearly full, and stops new documents when it is.

**Blocked by:** 35 (document library grid), app redesign 12 (design)

**Status:** ready-for-agent

- [ ] The server keeps each account's storage use as tiles are saved, duplicated and deleted, counting each distinct tile once per account; existing accounts are counted once when this ships
- [ ] The meter sits bottom-left of the library: "1.2 GB of 5 GB used", updating without a reload (12a)
- [ ] From 90% it turns vermilion: "4.7 GB of 5 GB used. Delete or export what you no longer need." (12m)
- [ ] Full: "Storage full: 5 GB of 5 GB. Delete a document to make room."; New document and Duplicate are disabled with the reason, and the server refuses them too (12n)
- [ ] When full, opening, renaming, exporting, deleting and syncing an existing painting still work, so no strokes are lost
- [ ] Deleting a document lowers the figure at once
- [ ] Tests cover counting shared tiles, duplicating, deleting and the refusal at the limit
