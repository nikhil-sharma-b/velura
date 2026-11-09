# 28: History putting a stroke away costs the next stroke's frames

**What to build:** 24 found that the benchmark waits for history between strokes (`engine.save()`), and an artist does not. With that wait taken out of a scratch run, pen down 120 ms after pen up, the 512 px "wet, scatter" row at 8192² opened some 2 to 4 ms later and its p95 was 2.6 ms higher (measured while 24 was trying a hold on scattered dabs that it did not keep, so the figures want taking again).

What is known (`docs/design/benchmark.md`, "A stroke after a pause opened late (live brushes 24)"):

- A thrown stroke of that row changes 300 to 500 tiles. History reads them back in one buffer of 160 to 256 MiB, copies each tile out of it, copies each again into the store, hashes it, and compresses what is past the 64 MiB kept raw. That takes 2 to 3 s, on the main thread or waiting on it.
- `CompressionStream` is fed a `Blob` per tile; a tile that is not flat is slow.
- The readback buffer is as large as the stroke's bounding box, not as what changed.

Find what of this runs on the main thread and move it off, or break it up so a frame is not kept waiting: a worker for the hashing and compression is the obvious shape. Decide whether the benchmark should have a pass that does not wait for history, since that is how a person paints.

Measure with `bun run bench/run.ts --wet`, the "wet, scatter" rows, with the wait before pen-down removed in `bench/driver.ts`.

**Blocked by:** [24](24-thrown-pickup-stroke-opens-late.md)

**Status:** done

- [x] A stroke begun while history is still putting the one before away holds the p95 it holds when history is waited for
- [x] What history does on the main thread after a stroke of non-flat tiles is named in the benchmark document
- [x] Whether the benchmark gets a pass that does not wait for history is decided
