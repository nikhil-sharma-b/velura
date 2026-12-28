# 15: Export, share and versions states code changes from the design

**What to build:** The code changes app redesign 27's design needs.

**Blocked by:** app redesign 27 (design), 33 (Share & export card), 34 (version history panel)

**Status:** done: branch `app-redesign-code/export-share-versions-states`

- [x] SVG shows Paint layers as a segmented control, Embed as PNG images · Leave out, with a line under it ("Paint layers go in as pictures; shapes stay sharp." / "Only shapes go in. Paint layers are left out."), and Keep brush settings as a switch with "Larger file" (today a `<select>` and a checkbox); Size hides for SVG and Velura backup; backup has no options and its button reads Export Velura backup
- [x] The Share link tab knows whether the device is online and whether someone is signed in: offline or signed out, Create link is disabled (hairline fill, ink-3 label) with the reason in the footer line ("Offline. Links need a connection." / "Signed out. Links belong to your account.") and a tooltip on hover or focus (a disabled button gets no pointer events, so it hangs on a wrapper); signed out, Sign in takes Revoke link's place and goes to sign-in
- [x] Signing in from the Share link tab comes back to the studio, on the same painting (today it ends in the library, where the painting was carried)
- [x] Offline, the Share & export button stays enabled (exporting is local); only Create link disables
- [x] Signed out, the top bar's sync slot is empty
- [x] Creating: the field shows the turning arrows and "Creating link…", the button "Creating…" at its width; a failed `shareLinks.create` shows "The link could not be created." (or the server's "Sync this document before sharing it") in vermilion-ink in the footer line and the button reads Try again (today the library's `createShare` has no catch)
- [x] A failed `shareLinks.revoke` keeps the in-place confirm open with "Not revoked. The link still works." in vermilion-ink and Try again focused; Keep and Esc back out (today `onRevoke` has no catch and the toast says revoked regardless of order)
- [x] Version panel with no points shows Now, then "No earlier versions yet" (13 ink) and "One is kept each time this document syncs to the cloud." (12 ink-2), and the panel hugs it
- [x] Restoring: Restore keeps its width and shows the spinner alone (aria-live "Restoring…"); Cancel, the preview bar and the panel are inert while `busy`
- [x] Restore failed: the confirm stays open, "That version could not be saved. Try restoring it again." replaces its body in vermilion-ink, focus returns to Restore (today the message shows in the panel)
- [x] ⇧⌘E opens the Share & export card (a command in `studio-commands.ts`, so it is listed in the palette and rebindable; nothing binds it today)
- [x] The Export button's tooltip is "Share & export · ⇧⌘E" (today "Export or import"), also on keyboard focus
- [x] Tooltips: the sync button "Version history" with the sync state as secondary words, the panel's × "Close · Esc"; each also on keyboard focus

## Notes

- 33 built the export and share states along with the card. What is left is the version panel's, the way back from signing in, and two tooltips.
- 34 built the version panel's states and the last two tooltips. What is left is the way back from signing in.

Decided while building the way back:

- The tab's Sign in names the painting in the address, `/signin?painting=<its id on this device>`, so a reload or a second tab keeps it. Only an id made on this device counts; anything else ends in the library.
- The painting has no address on the account until it is there, so the sign-in page moves it first and then opens `/d/<id>`. It goes before any other drawing, and the rest goes on moving while the artist paints.
- While it moves the page shows its spinner and 13q's "Moving from this device…", in ink-2, as 13q's ink-3 is for a dimmed card. No frame draws this moment. The studio does not reopen the card.
- If it cannot be moved, or was never painted on and so never saved, signing in ends in the library as before. The library tries again and says how it went. Each kind of work has one error toast now, so the two tries do not say it twice.
- Every other Sign in still ends in the library, as 13 draws it. The form no longer goes there itself: the page does, once it knows of the session, and the button says "Signing in…" until then.
- Undo does not come back with the painting. It never did: signing in leaves the page.
- Compared again in dark, which 33 and 34 had not done for all: 27a to 27c, 27e to 27i, and 27k to 27m. Two things were off in 27a and 27b. Keep brush settings sat 2 px high in both themes, and its knob in dark is ink-2 when off. The settings and filter frames (10e, 9c) draw that knob dark, so only this switch differs.
- 50 and 51 are new: a carried painting leaves its placed images' originals behind, and the key symbols are not Inter's.
