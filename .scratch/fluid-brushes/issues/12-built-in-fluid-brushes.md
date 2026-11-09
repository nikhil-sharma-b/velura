# 12: Built-in fluid brushes

**What to build:** The library opens with four fluid brushes: a watercolour wash (wide, wet), a watercolour detail brush (small, drier), an ink wash, and a water brush that lays water and no pigment. This is also where the look is tuned on the real engine, with a pen: the prototype's defaults were tuned by screenshot.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [08](08-water-past-what-the-paper-holds-blooms.md), [11](11-fluid-in-the-brush-editor.md)

**Status:** done, but for the pen ([31](31-the-fluid-look-is-tuned-with-a-pen.md))

- [x] The four brushes are in the library on a fresh install, after the wet built-ins
- [x] Each is ordinary brush data with `fluid` set, editable and duplicable
- [x] The water brush lays no pigment, softens a wet edge and starts a bloom in a wet wash
- [x] The engine constants (levelling, what the paper holds, paper relief, lift-back, the edge band) are set here and recorded in the architecture document
- [ ] (looked at from pictures and left as built; the judgement by eye with a pen, and the weak ends, are [31](31-the-fluid-look-is-tuned-with-a-pen.md)) The rim as [06](06-washes-dry-with-a-darker-edge.md) built it is tuned by eye: it is strong, not thin as the PRD noted of the prototype, and weaker on a stroke's ends than its sides (`MAX_EDGE`, `EDGE_REACH`)
- [x] The bloom front as [08](08-water-past-what-the-paper-holds-blooms.md) built it is softened or ticketed: it is a cell hard, stepped along a diagonal and notched by the paper's relief (the PRD's ticks), and a flooded wash is mottled inside (`FLUID_HOLDS`, `SPILL`, `ABSORB`)
- [x] A single tap of a flooded brush blooms: one dab lays half the brush's depth of water ([08](08-water-past-what-the-paper-holds-blooms.md)), so only dabs two deep flood
- [x] Goldens are regenerated deliberately, darwin and linux: none changed, below

**What was built:** `FLUID_BRUSHES` in `engine/brush/presets.ts`, shelved as the set "Fluid" after "Wet": Watercolour wash (radius 36, water 0.6), Watercolour detail (radius 6, water 0.35), Ink wash (radius 18, water 0.5, bleed 0.85, almost no granulation) and Water brush (flow 0, water 1). The three that lay paint carry no more than the paper holds and keep their edge; the water brush alone floods. Its library preview is drawn by its water. The constants are in a table in the architecture document, §6.2.

**Tuned, from pictures read back through the engine, not with a pen:**

- *One dab lays the brush's whole depth of water,* so a tap of a flooded brush blooms. [08](08-water-past-what-the-paper-holds-blooms.md) found this moved the flat wash and speckle bounds, and it did: water laid whole runs nowhere, so the flow that used to even a stroke out along its length and to its sides is gone, and a stroke dries as its dabs laid it, a little thinner at its sides and ends. The flat wash bound went from a quarter to three tenths of the centre, and the speckle tests now measure a box a radius in from the stroke's ends, where dabs lie evenly; there a flat wash's speckle is 0.018 and a fully granulated one's 0.058.
- *`MAX_GRANULATION` came down from 16 to 6.* At 16 a third of `granulation` was blotches the size of the paper's coarsest grain, and no rim.
- *The rim (`MAX_EDGE` 12, `EDGE_REACH` 6) was looked at and left.* At half `edge` it is a dark band along a stroke's sides. It is weaker on the ends, which are laid with less pigment; nothing was done about that.
- *The bloom front is ticketed,* [30](30-the-bloom-front-follows-the-cell-grid.md). Creep from a cell's corners was tried and made no visible difference; the stair is the cell grid, and a laid edge has it too. The mottle inside a flooded wash is slight at these constants and was left.
- *`FLUID_HOLDS`, `SPILL`, `ABSORB`, `FLOW`, `FLUID_RELIEF`, `LIFT`* are as they were.

**Goldens:** none changed. The one fluid golden is read with no step run, and no other golden draws a fluid brush or the library.

**Not done:** tuning with a pen, which an agent cannot do: [31](31-the-fluid-look-is-tuned-with-a-pen.md).

**Not in this ticket, by decision:** importing presets from other programs ([20](20-watercolour-preset-import.md)).
