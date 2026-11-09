# 13: Fluid brushes hold D30

**What to build:** The bar is unchanged: 120 fps at 8192² and under 10 ms pointer to pixel, and it is the stroke's. The simulation has a budget of two milliseconds a frame; when a frame is over, steps are skipped and paint moves and dries more slowly in wall time, ending in the same place. Measure it and write it down.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [05](05-a-wash-larger-than-the-wet-tile-limit-keeps-painting.md), [10](10-tips-dynamics-scatter-and-colour-jitter-on-fluid-dabs.md)

**Status:** done

- [x] The benchmark records step cost at 16 and 64 wet tiles, worst case (every cell wet, neighbours of different colours)
- [x] The benchmark records the batched deposit at a 64 px and a 512 px brush
- [-] A stroke drawn while 64 tiles are wet meets D30 — its frame rate does (400 fps unpaced); pen-to-pixel under 10 ms needs a 120 Hz display, which there is none of
- [x] Over budget, steps are skipped, the pen does not lag, and the wash ends in the same pixels as an unloaded run
- [x] On a 60 Hz display two steps run a frame when the budget allows
- [x] The wet tile limit is confirmed or moved from the measurement, and the number is in the benchmark document
- [x] The limit is weighed with the ring ([08](08-water-past-what-the-paper-holds-blooms.md)): a flooded stroke along a row takes three slots for each tile it reaches, and a ring tile with no slot free is a wall to a bloom
- [x] Any row that misses the bar gets its own ticket

**From [10](10-tips-dynamics-scatter-and-colour-jitter-on-fluid-dabs.md):** `bun run bench/run.ts --fluid` and its table in `docs/design/benchmark.md` ("Fluid dabs: one batch and one pour a frame") record the batched deposit at 64 px and 512 px: the dab is not the cost. Rows found over the bar there, for this ticket to ticket: a 512 px fluid brush at 8192² reads back and allocates with the pen down in every row (the wash outgrows the wet tile limit and settles under the pen), twice as often with a tip, and with scatter count 16 misses outright (88.7 / 245.1 ms paced). The cause was read from the code, not measured.

**Done:** `engine/gpu/fluid-clock.ts` gives the clock its 2 ms budget, reckoning a step's cost from fences around the steps by the slope across measurements, since a fence's own latency is larger than a step. The steps run after the frame is presented, not before the stroke's work. `bun run bench/run.ts --fluid-load` and its section of `docs/design/benchmark.md` record the step at 16 and 64 wet tiles and strokes over 64 wet tiles; the limit stays at 64. Ticketed: [33](33-a-large-fluid-brush-at-8192-settles-under-the-pen.md) (the 8192² 512 px rows from 10) and [34](34-the-pen-down-copy-allocates-with-the-pen-down.md) (allocations with the pen down).
