# 39: Document card: name, paper, board and drying

**What to build:** The artist clicks the document name to rename the painting and to change what it lies on: its paper, how the board is tilted and how wet paint dries. A backup is imported from here too.

**Blocked by:** 19 (studio edges), app redesign 38 (design)

**Status:** ready-for-agent

- [ ] The document name in the top edge is a button with hover, pressed and focus states and the tooltip "Name, paper, board and drying" (38a); it opens a card 320 wide, 8 under it, that grows downward only (38b)
- [ ] Esc, a click on the canvas or a stroke closes it; focus goes back to the name
- [ ] Name: a field at the top of the card, signed in and signed out (new; today the studio only shows the name). A click selects it all; opening the card does not focus it
- [ ] While typing, the label line shows ↵ Save and Esc Cancel with each key in a small keycap (16 high, key 10)
- [ ] Enter or clicking away saves, Esc puts the old name back and leaves the card open, blank becomes "Untitled"; the same trimming and length limit as in the library (38o)
- [ ] The top bar changes only once the name is saved. A name that cannot be saved keeps the draft, says "Could not save this name. Try again." in the label line, and moves nothing (38p)
- [ ] Signed out, the name is kept on this device with the painting and goes with it into the library on sign-in
- [ ] Paper: Hot press, Cold press or Rough with the real grain; one undo step, and wet paint dries first
- [ ] Board: steepness from Flat to 100% and a dial for which way is down; ← → turn it by 15°, ⇧ by 1°, and it takes no input while flat (38c, 38d)
- [ ] Pause drying is a switch, and Dry now is disabled with "Nothing is wet · paint with a fluid brush first" when nothing is wet (38c)
- [ ] Import a Velura backup… asks before it replaces the painting, because undo cannot bring it back (38f, new); cancelling changes nothing
- [ ] A file that cannot be read says so under the row, and the painting is unchanged (38g)
- [ ] New artwork… is always in the card. Signed in it opens the New document dialog (today's until 36, new in the studio), and the current painting stays in the library; signed out it clears the canvas and sets the name back to Untitled after asking, with focus on Keep artwork (38e)
- [ ] Signed out there is no sync icon, and the pin sits next to the name (38c)
- [ ] The paper, board, drying and new artwork controls 19 left on the top edge (`top-edge.tsx`), and import in the old export dialog, are gone
- [ ] Browser tests cover renaming (saved, cancelled, blank, rejected, signed out), changing paper and undoing it, the flat board, import confirmed and cancelled, and a bad file
