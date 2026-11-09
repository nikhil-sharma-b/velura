# 08: Water past what the paper holds blooms

**What to build:** Dampness advances into dry paper only beside water standing deeper than the paper holds. A flooded stroke, or water dropped into a wash, pushes the damp edge outward and carries pigment with it: a bloom. A dab reaching a tile also allocates its eight neighbours, so a bloom can cross into a tile no dab touched.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] A stroke with ordinary water keeps the edge the brush gave it
- [x] A flooded stroke ends wider than it was laid
- [x] Water laid into a drying wash leaves a lighter centre and pigment pushed outward
- [x] A bloom beside a tile border crosses it with no wall and no seam
- [x] A bloom front has no tick or stair artefacts at ordinary zoom, or the ticket records what remains for [12](12-built-in-fluid-brushes.md): artefacts remain, recorded below
- [x] Neighbour tiles allocated for a body are freed with it

**What remains of the bloom front, for [12](12-built-in-fluid-brushes.md):** the front is one cell hard and follows the cell grid. At ordinary zoom it is stepped along a diagonal, two pixels a step, and notched a cell deep where the paper's relief holds it back (the PRD's ticks). Dampness creeps only across a cell's four faces and a cell is damp enough to take water after one step, so nothing softens the front; a creep that counted the diagonals, or a glaze that faded pigment by the paper's dampness at the front, are the two things to try. A flooded wash is also mottled inside, where deep water moves pigment for longer than the earlier tickets' washes did.

**Decided here, beyond the ticket's text:**

- *Water is poured to a depth, not by the dab.* Laid dab by dab and capped, every stroke at ordinary spacing filled its cells to the cap, so "ordinary" and "flooded" were the same stroke. The brush now fills a cell to its `water` as a share of the most a cell holds. A cell holds twice what it did, so a brush at 0.5 lays exactly the water it did before and nothing tuned in 02 to 07 moved; the paper holds 0.6, and a brush above that floods.
- *One dab lays half the brush's depth.* Dabs two deep fill a cell to it, which any stroke at ordinary spacing is; a single tap of a flooded brush, or a stroke spaced so its dabs do not overlap, lays half and does not bloom. A dab that laid the whole depth by itself moved what 02 to 07 tuned (the flat wash and the speckle bound both failed), so it is left for [12](12-built-in-fluid-brushes.md), which tunes the look.
- *A body's deadline is counted from the depth its brush fills to,* not from the most a cell holds: a drier mark is freed sooner, and a flooded one is kept twice as long as a wash at 0.5.
- *Only a brush that floods takes a ring.* The PRD gives every dab's tile one. A brush at `water` of 0.6 or less cannot bloom, so its ring would be nine times the tiles to step for nothing: with a ring for every stroke, CI's software GPU ran a browser shard past its fifteen minutes. An ordinary wash is stepped, joined into bodies and counted against the limit as before. What is lost: water from a flooding brush that runs through an ordinary wash already wet stops at the border of a tile no ring covered.
- *Rings join bodies.* Two flooded washes are two bodies only when three tiles clear of each other. That is the PRD's rule ("joined through allocated neighbours").
- *A ring takes three slots for every one a flooded stroke along a row reaches,* so a flooded wash meets the wet tile limit sooner. [13](13-fluid-brushes-hold-d30.md) confirms or moves the limit.
- *A flooded body settles every tile it holds,* ring included, and gives history their box: where a bloom went is not read back. A body no flooding brush touched settles as before.
- *Bloom reach is a few cells,* more at a slow `drying`: the front waits on water levelling into it. It is bounded by the cell as bleed is ([21](21-bleed-reach-for-large-brushes.md)), and the constants (`FLUID_HOLDS`, `SPILL`, `ABSORB`) are [12](12-built-in-fluid-brushes.md)'s to set.

**Not in this ticket, by decision:** directional flow ([19](19-directional-flow.md)).
