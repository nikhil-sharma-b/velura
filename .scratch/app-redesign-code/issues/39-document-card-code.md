# 39: Document card: name, paper, board and drying

**What to build:** The artist clicks the document name to rename the painting and to change what it lies on: its paper, how the board is tilted and how wet paint dries. A backup is imported from here too.

**Blocked by:** 19 (studio edges), app redesign 38 (design)

**Status:** done: branch `app-redesign-code/document-card`

- [x] The document name in the top edge is a button with hover, pressed and focus states and the tooltip "Name, paper, board and drying" (38a); it opens a card 320 wide, 8 under it, that grows downward only (38b)
- [x] Esc, a click on the canvas or a stroke closes it; focus goes back to the name
- [x] Name: a field at the top of the card, signed in and signed out (new; today the studio only shows the name). A click selects it all; opening the card does not focus it
- [x] While typing, the label line shows ↵ Save and Esc Cancel with each key in a small keycap (16 high, key 10)
- [x] Enter or clicking away saves, Esc puts the old name back and leaves the card open, blank becomes "Untitled"; the same trimming and length limit as in the library (38o)
- [x] The top bar changes only once the name is saved. A name that cannot be saved keeps the draft, says "Could not save this name. Try again." in the label line, and moves nothing (38p)
- [x] Signed out, the name is kept on this device with the painting and goes with it into the library on sign-in
- [x] Paper: Hot press, Cold press or Rough with the real grain; one undo step, and wet paint dries first
- [x] Board: steepness from Flat to 100% and a dial for which way is down; ← → turn it by 15°, ⇧ by 1°, and it takes no input while flat (38c, 38d)
- [x] Pause drying is a switch, and Dry now is disabled with "Nothing is wet · paint with a fluid brush first" when nothing is wet (38c)
- [x] Import a Velura backup… asks before it replaces the painting, because undo cannot bring it back (38f, new); cancelling changes nothing
- [x] A file that cannot be read says so under the row, and the painting is unchanged (38g)
- [x] New artwork… is always in the card. Signed in it opens the New document dialog (today's until 36, new in the studio), and the current painting stays in the library; signed out it clears the canvas and sets the name back to Untitled after asking, with focus on Keep artwork (38e)
- [x] Signed out there is no sync icon, and the pin sits next to the name (38c)
- [x] The paper, board, drying and new artwork controls 19 left on the top edge (`top-edge.tsx`), and import in the old export dialog, are gone
- [x] Browser tests cover renaming (saved, cancelled, blank, rejected, signed out), changing paper and undoing it, the flat board, import confirmed and cancelled, and a bad file

## Notes

Decided while building it:

- Signed out, the name is in the document's own manifest on this device, which signing in already carries to the library. `convex/` is unchanged: `documents.rename` and `claimAnonymous` had what this needs.
- Signed in, a rename without a connection is refused at once and stays in the field, as palettes do it. Convex would hold it and send it later, with the bar still showing the old name.
- 38c and 38d leave out "Saved on this device", "Sign in to keep it" and "Drying paused", so they are gone from the top edge. The documents icon they draw is now the way to sign in. What this loses is in 48.
- A backup is read before it is asked about, so a file that can't be read is never a question. Closing the card while one is being read drops it.
- After an import the painting keeps the name it has. Every backup says "Untitled", whatever the painting was called.
- The import no longer waits for the upload to finish before the dialog closes; the sync icon says how that goes.
- "Clear canvas" in the command palette keeps the name. Only New artwork… sets it back to Untitled.
- Import has left the export dialog, whose button and title are "Export" until 33 makes it Share & export.
- The palette's line for "paper", "board", "rename" and "import" points at the card.
- Making a document from inside the studio goes from one document to another, which nothing did before, so the studio is keyed by the document.

Not in the frames, so the plainest thing: the documents icon's tooltip signed out, "Documents · Sign in to keep this painting"; "Reading…" at the end of the import row and "Replacing…" on the button; a toast when a name fails to save after the card was closed, with the name still in the field on opening it again; the flat dial's tooltip has no arrows, as they do nothing.
