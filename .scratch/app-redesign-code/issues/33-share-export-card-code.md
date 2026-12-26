# 33: Share & export card

**What to build:** One card from the Share & export button exports the painting at a chosen size and makes or revokes its share link without leaving the studio.

**Blocked by:** 19 (studio edges), 39 (document card), app redesign 11 (design)

**Status:** ready-for-agent

- [ ] Card 340 wide, 8 under the button, with Export and Share link tabs; it grows downward only
- [ ] Export: PNG, JPEG, SVG and Velura backup with today's names and descriptions; JPEG has quality with a size estimate (11a, 11b)
- [ ] Size ½×, 1×, 2× with the pixels shown (new); the exported file has exactly those pixels, and a size over the canvas limit is disabled with the reason
- [ ] The file takes the painting's name, "Winter branch.png" (today every export is "untitled-artwork"); a painting with no name downloads as "Untitled", and characters a file name can't hold become "-"
- [ ] Exporting locks the choices, shows progress and turns the button into Cancel (11c); done reads "Downloaded · 4.1 MB" with Export again (11d); a failure shows its message and Try again (11e)
- [ ] Share link (new in the studio): not shared (11f), created with Copy → "Copied ✓" for 2 s and when it was shared (11g), and revoke confirmed in place with Keep and Revoke (11h)
- [ ] A link made here shows in the library and the other way round; a revoked link stops working at once
- [ ] Importing a backup is not in this card; 39 moves it to the document card
- [ ] The old export dialog is gone
