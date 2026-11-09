# 32: A thrown wet stroke takes two seconds to be put away, all of it compression

**What to build:** 30 has history read back the tiles a stroke's dabs drew into and no others. The 512 px "wet, scatter" row at 8192² went from 480 tiles (240 MiB) to 339 (169.5 MiB) and still takes 2.0 s median, 2.3 s worst, from pen-up to history settled (`docs/design/benchmark.md`, "History reads back the tiles a stroke drew into (live brushes 30)"). The tiles left out were never the cost: what is left is deflating the 200 or so changed tiles past the 64 MiB kept raw, a `Blob` and a `CompressionStream` apiece on the worker, one after another, 5 to 8 ms a tile where the tile is not flat.

It is off the main thread and costs the next stroke no frames (28), so what it costs is an undo pressed within two seconds of a thrown stroke, which waits for it, and memory held raw meanwhile. Decide whether that matters; if it does, the candidates are compressing several tiles at once (a second worker, or streams run side by side), a faster codec than deflate for the warm tier, or letting undo act on tiles still raw.

Measure with `bun run bench/run.ts --wet --unwaited`, the "pen-up to history settled" column.

**Blocked by:** [30](30-history-reads-back-the-strokes-bounding-box.md)

**Status:** done (2026-10-12, reopened from wontfix with the measurement; [PR #93](https://github.com/nikhil-sharma-b/velura/pull/93), merged into dev)

- [x] Whether two seconds of settling after a thrown stroke is worth shortening is decided, with what an undo pressed inside it waits for measured
- [x] If it is, the time from pen-up to history settled for the 512 px "wet, scatter" row at 8192² is in the benchmark document, before and after — it is not: settling is left at 2010 / 2274 ms (30). What is in the document before and after is the undo that waited for it

**Outcome:** An undo pressed as a thrown 512 px wet stroke reached history took 2114 / 2653 ms median / worst at 8192², against 206 / 407 ms with history settled: it waited for the whole of the compression. It did not need to. Undo and redo called `history.settle()`, which waits for recording and then for the store's compression and spilling; a tile is whole once stored and the store answers a read of one it is deflating. They now wait for recording alone: 344 / 591 ms, the readback and hashing the step is made of plus the undo itself. Settling is not shortened, since only a save waits on it now; none of the three candidates (a second worker, a faster codec, raw-tile undo as a store feature) was needed.

`bun run bench/run.ts --wet --undo` is the measurement (`--large` for 8192² alone). Tables: `docs/design/benchmark.md`, "An undo pressed while a stroke is being put away (live brushes 32)". `tests/unit/history.test.ts` holds that undo does not wait for compression, and the race test that injected a stroke during the store's settling now injects it during the readback undo waits on (checked to fail without the re-check loop).

Typecheck, lint, format pass; 1398 unit tests and `tests/browser/history.spec.ts` (10) pass. Full browser suite not run locally; CI on `01ff2e0` is [green](https://github.com/nikhil-sharma-b/velura/actions/runs/38258841735): build, static, unit, all six browser shards and `ci`.

Not measured: how the settled undo's 200 ms divides between inflating and writing tiles.
