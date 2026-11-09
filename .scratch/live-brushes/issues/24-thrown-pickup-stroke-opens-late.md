# 24: A wet stroke that throws and picks up opens late

**What to build:** 20 kept cancel pages between strokes and measured what was left. A 512 px wet brush with heavy pickup, count 16 thrown four radii, on 8192² still opens a stroke in 20.1 ms and holds a p95 of 22.3 ms, where the same brush unscattered opens in 3 ms and holds 16 ms.

What is known (tables in `docs/design/benchmark.md`, "A wide-thrown wet brush's opening frame (live brushes 20)"):

- It needs pickup and throw together, and goes away when the dabs lay a flat colour with pickup still running. The load becomes a patchwork and the dabs lay it.
- It is not the opening step's sixteen dabs: a stroke opening on one dab, or on none, is as late.
- It is not page allocation, the pigment mix, the reservoir's size or its clears, the area a dab copies, the present pass, the rest between strokes, or a stalled main thread.
- It is the stroke and not the layer: unscattered strokes over ground this brush covered open in 3 ms.
- About 5 ms of it is history: with no history recorded the frame opens in 16 ms. History compresses older tiles with `CompressionStream`, and tiles that are not flat are slow to compress. `engine.save()` waits for that, and the frame is late all the same.
- The bench's "ms/frame, unpaced" is a mean over every interval, the pause between strokes included, so history's settling shows up in it as if it were frame cost.

Find the remaining 10 ms. The fences `onSubmittedWorkDone` gives resolve a batch at a time and cannot split one frame's work, so this wants GPU timestamps per pass, or a Metal trace, on the opening frame. Look at what a thrown stroke leaves behind that an unscattered one does not: it changes several times the tiles, so history reads back, hashes, copies and compresses several times the bytes, and the readback buffer is as large as the stroke's bounding box.

Decide separately whether the bench's unpaced mean should leave out the intervals between strokes.

Measure with `bun run bench/run.ts --wet`, the "wet, scatter" rows.

**Blocked by:** [20](20-wide-thrown-wet-dabs-opening-frame.md)

**Status:** done (the p95 was closed in [29](29-a-large-wet-dab-costs-half-a-millisecond.md), and history under a stroke that does not wait for it in [28](28-history-settling-costs-the-next-strokes-frames.md); box ticked 2026-10-12)

**Found:** two things, neither of them pickup. A texture no pass has drawn into for one to two seconds costs the next pass that does about 20 ms at 8192² (5 ms at 2048²), for any brush; this row was the only one whose history took two seconds, and the bench waits for history. That was the 10 ms. And a scattered step's sixteen dabs land in one frame, 7.4 ms of drawing, which is the p95. The tables are in `docs/design/benchmark.md`, "A stroke after a pause opened late (live brushes 24)"; `bun run bench/run.ts --cold` reproduces the first.

**Decided:** what a stroke draws into is kept warm while the artist is at the canvas (a pass that draws nothing, every 800 ms, for thirty seconds after the pen was last over it). The bench's unpaced mean leaves out the interval between strokes. Holding a step's dabs to four a frame was tried and not kept: it brought the p95 to 19.0 ms by laying dabs up to three frames after their sample, which pen-to-pixel does not see.

- [x] The 512 px "wet, scatter" row at 8192² opens a stroke in a frame, as the unscattered wet rows do (11.3 ms, from 20.1 ms, inside a 13.3 ms frame; theirs are 2.3 to 4.9 ms, and the rest of the way is 29's)
- [x] Its p95 is level with the other wet rows (22.5 ms against 15.8 to 17.7 ms here; 17.1 to 17.2 ms in 29)
- [x] What the thrown, picking-up stroke's first frame waits on is named in the benchmark document
- [x] History settling a stroke of non-flat tiles does not reach the next stroke's opening frame (waited for, as the bench does; a stroke that does not wait is 28's)
