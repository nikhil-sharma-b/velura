# 20: A large wet brush thrown wide opens its stroke late

**What to build:** 12 let wet brushes scatter and multiplied the wet spacing floor by the scatter count, which holds the number of dabs in a frame. One row of the wet bench still misses D30: a 512 px wet brush with heavy pickup, thrown four radii (count 16), on an 8192² document. Its frames are level in the median (15.9 ms), but the frame a stroke opens in takes 192 ms and the p95 is 41 ms.

The count is not the cause: count 4 at the same throw is as slow, and count 16 stacked on the path or thrown one radius is close to the rest of the table. It is the throw. Each dab lands on tiles no dab has touched and each is copied out for a cancel (smudge 06); the first step of a stroke can reach some 120 tiles, which is two 32 MiB cancel pages allocated in that frame, the stroke before having just released them. Keeping the pages between strokes cut the opening frame from 168 ms to 51 ms in one run (and 27 ms to 15 ms with no pickup). The remaining gap is there only with pickup and its cause was not found.

Decide: whether cancel pages past the first are kept between strokes (and up to how many, at 32 MiB each), or allocated ahead of need, or whether a wet brush's throw is limited by its size. Find what pickup adds to a dab that lands on fresh tiles.

Measure with `bun run bench/run.ts --wet`, the "wet, scatter" rows. The one-variable table is in `docs/design/benchmark.md`, "Scatter on wet brushes (live brushes 12)".

**Blocked by:** [12](12-scatter-on-wet-brushes.md)

**Status:** done (the row was closed through [24](24-thrown-pickup-stroke-opens-late.md) and [29](29-a-large-wet-dab-costs-half-a-millisecond.md); boxes ticked 2026-10-12)

**Decided:** cancel pages are kept between strokes, up to four (128 MiB, 96 MiB more than before). Not allocated ahead of need, and a wet brush's throw is not limited by its size: thrown one radius the row opens in 10 ms but its p95 is still 21.7 ms, so the limit would cost the brush its reach and not buy the frame.

**Found:** on 2026-10-11 the opening frame was 22 ms and not 192 ms. Keeping the pages takes 2 ms off it. The rest is not the page allocation, the count, the pigment mix, the reservoir or the present pass; it goes away when the dabs lay a flat colour. About 5 ms is history compressing the stroke before. The tables are in `docs/design/benchmark.md`, "A wide-thrown wet brush's opening frame (live brushes 20)".

- [x] The 512 px "wet, scatter" row at 8192² opens a stroke in a frame, as the unscattered wet rows do (20.1 ms here; 11.3 ms in 24, 4.2 ms in 29)
- [x] Its p95 is level with the other wet rows (22.3 ms against 16 to 17.5 ms here; 17.1 to 17.2 ms in 29, about a millisecond over the same runs' unscattered rows)
- [x] What pickup costs a dab on fresh tiles is explained in the benchmark document (24: it was not pickup; a texture left alone for a second or two, and a scattered step's sixteen dabs in one frame)
- [x] Memory held between strokes, if any more is, is recorded in the architecture document
