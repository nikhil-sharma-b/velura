# 23: A settle that writes nothing still removes the wet stroke entries

**What to build:** A settle takes the wet stroke entries out of history because their copies describe fields that no longer exist ([04](04-undo-redo-and-cancel-while-paint-is-wet.md)). That happens when the settle's entry is recorded, and a settle that wrote no tile has no entry. Dry now covers this case itself, by forgetting the wet strokes when it dried paint onto nothing. A body that dries by its own deadline does not: the simulation's advance answers only the settles that wrote, so the engine never learns that one ran.

The case is a body whose dabs reached only tiles or pixels off the canvas. Its slots are freed, the wet stroke entries stay, and undoing one puts that paint back into the wet fields. It is off the canvas, so nothing shows and no tile is ever written, but history then holds entries whose copies are of fields that are gone, and the wet surface holds slots for paint that had dried.

The advance should say that a settle ran whether or not it wrote, and the engine should forget the wet strokes for every one.

Spec: the fluid brushes PRD in the design docs ("It removes the wet stroke entries from history: their copies describe fields that no longer exist").

**Blocked by:** [04](04-undo-redo-and-cancel-while-paint-is-wet.md)

**Status:** follow-up (found in review of 04)

- [ ] A body that dries by its deadline with nothing on the canvas removes the wet stroke entries, as Dry now does
- [ ] Undo after it does not make any tile wet again
- [ ] A settle that did write is still one entry, and removes them in the same turn as it is recorded
