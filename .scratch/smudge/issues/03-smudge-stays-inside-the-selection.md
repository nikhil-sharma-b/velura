# 03: Smudge stays inside the selection

**What to build:** With a selection active, the Smudge tool changes only the selected pixels, the way painting inside a selection does. A feathered edge takes the smudge in proportion. The selection limits what is written, not what is read: paint just outside the selection can be dragged into it, but nothing outside is ever changed.

**Blocked by:** 01: Smudge smears paint

**Status:** done

- [x] A smudge stroke that crosses the selection's edge leaves every pixel outside the selection identical, read back through the engine facade
- [x] Pixels inside the selection are smeared as they are with no selection
- [x] A stroke that starts outside and moves in carries the outside paint into the selection
- [x] Along a feathered edge the smudge fades with the selection's strength instead of stopping at a hard line
- [x] With an inverted selection, the same rules hold for the inverted area
- [x] A stroke made wholly outside the selection changes nothing and adds no undo step
- [x] Undo of a smudge stroke made inside a selection restores the layer and leaves the selection as it was
