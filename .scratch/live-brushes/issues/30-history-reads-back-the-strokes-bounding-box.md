# 30: History reads back a stroke's bounding box, not what it changed

**What to build:** 28 moved history's hashing and compression to a worker and left the readback as it was: every tile of the stroke's bounding box, in one buffer. A thrown stroke of the 512 px "wet, scatter" row at 8192² reads back 130 to 480 tiles (up to 256 MiB) and finds half to three quarters of them changed (`docs/design/benchmark.md`, "History putting a stroke away, and the stroke after it (live brushes 28)"). The rest are copied out on the main thread, a millisecond at a time, and hashed on the worker only to be found the same.

Have the renderer say which tiles a stroke drew into (a scattered dab's own box, a wet dab's neighbourhood) and read back those alone. Measure the buffer's size and the time from pen-up to history settled, before and after, with `bun run bench/run.ts --wet --unwaited`.

**Blocked by:** [28](28-history-settling-costs-the-next-strokes-frames.md)

**Status:** done

- [x] A stroke's readback holds the tiles it drew into and no others
- [x] The time from pen-up to history settled for a thrown stroke is in the benchmark document, before and after
