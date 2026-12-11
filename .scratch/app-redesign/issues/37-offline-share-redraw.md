# 37: Redraw the offline Share state to match ticket 27

**What to build:** Frame 15q and its dark twin still dim the whole Share & export button offline with "Share needs a connection". Ticket 27 (27d) keeps that button live, because exporting needs no connection, and disables only the card's Create link with the reason.

**Blocked by:** 27

**Status:** ready-for-agent

- [ ] 15q on "Studio — system states" shows the Share & export button live (hovered: "Share & export · ⇧⌘E") or is replaced by a pointer to 27d, and its name says so
- [ ] The same on "Studio — system states (dark)"
- [ ] Ticket 15's decision "only Share needs a connection, so only it disables" says the card's Create link disables, not the button
- [ ] The system states behaviour note (point 4) matches DESIGN.md's system-states rule 4
