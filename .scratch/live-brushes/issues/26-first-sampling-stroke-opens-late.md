# 26: The first stroke to sample all layers opens late

**What to build:** 21 froze sampled artwork a 1024 px chunk at a time and brought the median opening frame of the "wet, all layers" rows to 3.4–5.7 ms on 8192². The worst opening frame is still 32.8–37.9 ms there, against 14.8–22.7 ms for the wet rows beside it, and 18.4–23.6 ms on 2048². It is one stroke in six: the first to sample.

That stroke is the one that allocates the first frozen pages (8 MiB each, `FROZEN_PAGES_KEPT` in `engine/gpu/renderer.ts`) and, from the second stroke, the window compositor's targets and bind groups. Which of those the frame waits on was not separated. Candidates: allocate the first pages and the window compositor's target when the setting is turned on, not at the first dab; check whether the first flatten compiles a pipeline.

Measure with `bun run bench/run.ts --wet`, the "wet, all layers" rows, worst first frame. Tables: `docs/design/benchmark.md`, "Sampled artwork frozen where the stroke reads (live brushes 21)".

**Blocked by:** [21](21-sampled-artwork-opening-frame.md)

**Status:** completed

- [x] What the first sampling stroke's opening frame waits on is named in the benchmark document
- [x] The worst opening frame of the "wet, all layers" rows at 8192² is level with the other wet rows

**Completed 2026-10-12.** Initialize the sampled destination carry and up to
four frozen pages before enabling sampling, without capturing artwork early.
The benchmark document names the first GPU use and records the diagnostic
fences and preparation probes. Idle-machine `--wet --opening` acceptance
repeat: 8192² all-layers worst opening 21.5 ms (64 px) and 20.1 ms (512 px),
within the ticket’s other-wet-row range of 14.8–22.7 ms; pickup controls
21.9 and 14.9 ms. Zero painting readbacks. Full wet sweep also recorded,
with concurrent browser-test load explicitly excluded from acceptance.

Typecheck, lint, formatting and 1382 unit tests pass. Full browser suite:
637 passed, one skipped, two UI timeouts; both timeouts pass twice in isolation.
Browser regressions hold allocation preparation and superseding toggles;
existing sampling pixel tests pass. The 120 Hz absolute target remains ticket 25.

**PR:** https://github.com/nikhil-sharma-b/velura/pull/87 (base `dev`).

**CI:** green on `b071b4a`: build, static, unit, six browser shards and required `ci`. https://github.com/nikhil-sharma-b/velura/actions/runs/38201057000
