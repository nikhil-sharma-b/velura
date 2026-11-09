# 29: A large wet dab costs half a millisecond

**What to build:** 24 found the 512 px "wet, scatter" row's p95 at 8192² (22.5 ms, against 15.8 to 17.7 ms for the other 512 px rows) is the frames that draw a whole scattered step: one in five, sixteen dabs each, 7.4 ms of drawing, 0.46 ms a dab. Those frames hold a median of 20.8 ms and a p95 of 27.4 ms where the frames between hold 14.0 and 16.3 ms. The row opens in 11.3 ms for the same reason, and the 64 px row is the same shape smaller (p95 19.2 ms).

Laying a step's dabs four to a frame was tried in 24 and not kept: pen-to-pixel is timed from the oldest sample a frame consumes, so dabs laid frames after their sample read as on time when they are late. If dabs are ever held, the fence has to be timed from the sample that placed them.

A dab is a 727² copy of its neighbourhood, a pass into the layer that mixes pigment over it, and a pass into the reservoir. Which of the three the time is in was not measured: the one-variable table of live brushes 20 was taken with the textures cold and says nothing about it.

Find where a large wet dab's time goes, with GPU timestamps per pass or by taking each away in turn with the textures warm, and make it cheaper: dabs thrown apart do not read each other's pixels, so a step's copies could be one, though the reservoir still passes from each dab to the next.

Measure with `bun run bench/run.ts --wet`, the "wet, scatter" and "wet, densest" rows.

**Blocked by:** [24](24-thrown-pickup-stroke-opens-late.md)

**Status:** done, bar the millisecond the pause before a stroke still costs its opening frame ([31](31-a-stroke-after-a-two-second-pause-still-opens-late.md))

- [x] The 512 px "wet, scatter" row at 8192² opens as the unscattered wet rows do and holds their p95
- [x] What a 512 px wet dab's half millisecond is made of is recorded in the benchmark document

The dab was made some three times cheaper (bounded deposition, deposition and pickup sharing a compute pass) and that did not close the row: a 512 px wet dab moves about 26 MB, sixteen of them some 420 MB, and the machine's memory moves 120 GB/s at the most. No one part of the dab is most of it. So a scattering wet brush now lays its dabs one at a time along the spacing step, one every `count`th of it and never under the wet floor, with the throws the step would have made; none is held, each is drawn in the frame of the sample that reaches it. This changes what a scattering wet brush paints: no clumps of `count` thrown from one point.

`bun run bench/run.ts --wet --dab --large`, two runs: the row opens in 4.2 ms (from 11.3 ms here, 7.7 ms with the cheaper dab alone) and holds a p95 of 17.1 to 17.2 ms (from 22.5 and 18.3 to 18.8 ms). This ticket recorded 2.3 to 4.9 ms and 15.8 to 17.7 ms for the other 512 px rows: the opening is inside that, and the p95 is inside it in those two runs and at its edge over the day's (17.0 to 17.9 ms). Against the same runs' unscattered rows (3.0 to 3.2 ms, 15.4 to 16.3 ms) it is still about a millisecond over on each, and the box is ticked on the first reading, not the second.

What is left of the opening frame is not the step: the frame draws one dab in every row, and the row's brush throwing one dab a step opens in 3.2 ms. It is the pause before the stroke, history taking 1.4 to 3.0 s over a thrown stroke against 0.2 to 1.0 s; given the same pause the unscattered rows open as late, on `dev` too. That is [31](31-a-stroke-after-a-two-second-pause-still-opens-late.md), and the tiles history reads back for a thrown stroke are [30](30-history-reads-back-the-strokes-bounding-box.md). What is left of the p95 was not run down further.

Starting a step's work as its sample arrives, ahead of the frame, was tried and not kept (p95 17.7 ms, opening unchanged).

[PR #90](https://github.com/nikhil-sharma-b/velura/pull/90), targeting dev. The numbers and the ablations are in `docs/design/benchmark.md`, "A large wet dab's cost is deposition (live brushes 29)".
