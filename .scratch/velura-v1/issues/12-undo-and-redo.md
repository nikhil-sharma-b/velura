# 12: Undo and redo

**What to build:** The artist can undo a mistake, undo many steps back to retreat from a direction that stopped working, and redo to compare two states. History stays fast deep into a long session, and a long session does not exhaust the tab's memory and force a restart.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Undo and redo work for painting, erasing and every layer operation
- [ ] One stroke is one undo step
- [ ] An undo entry references stored tiles rather than copying pixels
- [ ] History is bounded by bytes rather than by a step count
- [ ] Recent entries stay uncompressed in memory, older entries compress, and the oldest spill to disk
- [ ] Undo remains responsive at the deepest tier
- [ ] A long synthetic session crosses both the compression and spill boundaries without exhausting memory
- [ ] Undoing across the tier boundaries restores pixels exactly
