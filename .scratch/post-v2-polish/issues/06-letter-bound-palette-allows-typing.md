# 06: Palette shortcut on a plain letter doesn't block typing

**What to build:** When the command palette's toggle is rebound to a plain key (for example `L`), that key can still be typed into the palette's search box. Only a toggle chord that uses a modifier, or Escape, closes the palette while the search field has focus.

Found in browser QA of v2 (ticket 02): with the palette rebound to `L`, typing "clr lay" closed the palette at the first `l`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] With the toggle bound to a plain letter, typing that letter in the search box inserts it
- [ ] With a modifier toggle chord (the default), the chord still closes the palette from the search box
- [ ] Escape always closes the palette
- [ ] Unit or studio test covering both bindings
