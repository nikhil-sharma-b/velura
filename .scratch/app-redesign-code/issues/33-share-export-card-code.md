# 33: Share & export card

**What to build:** One card from the Share & export button exports the painting at a chosen size and makes or revokes its share link without leaving the studio.

**Blocked by:** 19 (studio edges), 39 (document card), app redesign 11 (design)

**Status:** done: branch `app-redesign-code/share-export-card`

- [x] Card 340 wide, 8 under the button, with Export and Share link tabs; it grows downward only
- [x] Export: PNG, JPEG, SVG and Velura backup with today's names and descriptions; JPEG has quality with a size estimate (11a, 11b)
- [x] Size ½×, 1×, 2× with the pixels shown (new); the exported file has exactly those pixels, and a size over the canvas limit is disabled with the reason
- [x] The file takes the painting's name, "Winter branch.png" (today every export is "untitled-artwork"); a painting with no name downloads as "Untitled", and characters a file name can't hold become "-"
- [x] Exporting locks the choices, shows progress and turns the button into Cancel (11c); done reads "Downloaded · 4.1 MB" with Export again (11d); a failure shows its message and Try again (11e)
- [x] Share link (new in the studio): not shared (11f), created with Copy → "Copied ✓" for 2 s and when it was shared (11g), and revoke confirmed in place with Keep and Revoke (11h)
- [x] A link made here shows in the library and the other way round; a revoked link stops working at once
- [x] Importing a backup is not in this card; 39 moves it to the document card
- [x] The old export dialog is gone

## Notes

Decided while building it:

- The export and share states of 15 (27a to 27h, 27l and ⇧⌘E) are built here too, since the card needs them. They are ticked there.
- `convex/shareLinks.ts` has a new query, `forDocument`, so the studio knows of a link made in the library and of one ended there. The owner has to push it. Until then the Share link tab stays blank with Create link disabled, and the painting opens as before.
- A JPEG starts at 85%, as drawn (it was 82). It is no longer cut down to 2048 px, which "exactly those pixels" rules out.
- The limit is a canvas's own, 8192 px a side, so 2× is out for a painting over 4096.
- The size estimate encodes a picture of up to a megapixel whole. For a larger one it encodes sixteen patches and scales them up.
- The percentage is of the file's steps, not of the time: three for a picture, one a tile for a backup, one a picture for an SVG.
- An export goes on with the card closed and downloads when it is done. Leaving the studio ends it.
- The choices are kept while the studio is open. The card always opens on Export.
- The tick in "Copied ✓" is an icon at the drawn size, as the web's cut of Inter has no ✓.
- The quality slider's rail runs the card's width, as 11b draws it; elsewhere the shared one stops 7 px short of each end. Its knob keeps inside the ends as every slider's does, so at 85% it is 7 px left of the drawn one.
- Sign in goes to `/signin`, which carries the painting to the library but does not come back to the studio. That part of 15 is still open.
- The library's own share dialog is as it was, and shows the same link. 35 draws it anew.
- A backup still says "Untitled" inside, whatever the file is called (39).

Not in the frames, so the plainest thing: the disabled 2×'s tooltip, "Too large · 8192 px a side at most"; what an SVG could not keep, listed under the foot; offline with a link, where Copy works and Revoke link is disabled with "connect to revoke the link"; Revoke as a spinner alone while it works; "The link could not be copied."; a toast when an export or a link fails after the card was closed; the tab before the account has answered; the year in "Shared 29 Jan 2024"; ⇧⌘E bringing the top edge out, leaving zen and closing the layer sheet, the brush editor and the document card.
