# 27: Export, share and versions, remaining states

**What to build:** The export, share link and version states ticket 11 left undrawn.

**Blocked by:** 11

**Status:** done

- [x] SVG and Velura backup chosen (size hidden; backup's "Leave out" and "Embed as PNG images" options — drawn under SVG, where the code has them)
- [x] Share link while offline or signed out: Create link disabled with the reason
- [x] Create link in progress and failed; revoke failed
- [x] Version history with no versions yet (empty)
- [x] Restoring in progress and restore failed (the code's "That version could not be saved")
- [x] Tooltips drawn for the Export, sync and close buttons
- [x] Dark twins of the new frames on the matching "(dark)" page, using Foundations → "Dark mode (ticket 17)"

## Design decisions

- Page "Studio — export, share & versions": 27a SVG with paint layers embedded, 27b SVG with paint layers left out, 27c Velura backup, 27d Share link offline (Create link hovered: its tooltip), 27e Share link signed out, 27f creating the link, 27g create failed, 27h revoke failed, 27i version history with no versions, 27j restoring, 27k restore failed, 27l Export button tooltip, 27m sync button tooltip, 27n Version history close tooltip. Rows from y 7000, two to a row, as the 11x frames.
- SVG and backup (27a–27c): "Leave out" and "Embed as PNG images" are the SVG export's options in the code (`export-dialog.tsx`, Paint layers), not the backup's, so they are drawn under SVG. Paint layers is a two-choice segmented control (the foundations one) with a line saying what the choice does ("Paint layers go in as pictures; shapes stay sharp." / "Only shapes go in. Paint layers are left out."); Keep brush settings is a switch with "Larger file" (the code's "Keep brush settings (larger file)" checkbox). Size hides for both. Velura backup has no options: the footer reads "Winter branch.velura" and Export Velura backup, as the code names it. (new: a segmented control and a switch in place of the code's select and checkbox.)
- Offline and signed out (27d, 27e): Create link is disabled (hairline fill, label ink-3, as the busy primary button in 12k) and the footer's status line gives the reason: "Offline. Links need a connection." / "Signed out. Links belong to your account."; hover or focus gives the tooltip "You're offline · connect to create a link" (signed out: "Signed out · sign in to share"), beside the button over the empty field so the reason line stays readable. Signed out, Sign in takes Revoke link's place, and the sync slot is empty because nothing syncs (so there are no versions either). Offline, the Share & export button stays live because exporting needs no connection; this supersedes 15q, which dims the whole button (15q and its dark twin are left as drawn).
- Creating (27f): the field shows the turning arrows and the code's "Creating link…"; the button reads "Creating…" in the busy style at Create link's width (the spinner sits in the field so the label fits). Create failed (27g): the status line reads "The link could not be created." in vermilion-ink and the button becomes Try again. The code throws "Sync this document before sharing it" for a document that has never synced; that message takes the same line. Revoke failed (27h): the in-place confirm stays, "Not revoked. The link still works." in vermilion-ink, Try again keeps the focus, Keep or Esc backs out. (new: the code has no failure state for either.)
- No versions (27i): Now, then the code's "No earlier versions yet. One is kept each time this document syncs to the cloud." as a title and a line; the panel hugs its content.
- Restoring (27j): Restore is too narrow for "Restoring…", so it keeps its 76 width with the turning arrows alone (screen readers hear "Restoring…"); Cancel, the preview bar's buttons and the panel are inert until it lands, as the code's `busy`. Restore failed (27k): the confirm stays open and the code's "That version could not be saved. Try restoring it again." takes the body's slot in vermilion-ink, so nothing moves; focus is back on Restore. The version is still on the canvas on trial, as the code keeps it.
- Tooltips (27l–27n): Export: "Share & export · ⇧⌘E", right-aligned to the button so it stays on screen. Sync: "Version history" with the sync state as the secondary words (Saved to your account, Saving…, Offline…, Couldn't sync), so the foundations sync tooltip keeps its words and says what a click does. Version history's ×: "Close · Esc" (the layer name 11 gave it), to the right of the panel so it covers no row. Tooltips over the painting (the top bar's, and the ×'s, which hangs beside the panel) follow the painting's paper.
- Dark twins of 27a–27n are on "Studio — export, share & versions (dark)" at the same positions, built from the dark 11x frames: card, panel and dialog take the dark tokens (the card and panel tooltips invert: ink 90% with a paper label and ink-3 secondary, as 26d dark), the painting and top-bar chrome stay as in light.
- Foundations → "Controls · Export, share & versions (ticket 27)": SVG options, disabled Create link with its tooltip, the creating field and button, the two failure footers, the empty version list, the busy Restore and its error, and the three tooltips, with the rules under them. DESIGN.md gains the disabled primary button and the narrow busy button.
- The behaviour notes on both pages gain points 9–15.
- Code changes are in app redesign code 15. Redrawing 15q to match 27d is app redesign 37.
