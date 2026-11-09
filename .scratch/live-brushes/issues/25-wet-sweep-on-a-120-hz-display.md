# 25: The wet sweep on a 120 Hz display

**What to build:** D30's latency target is under 10 ms pen-to-pixel. Every wet and sample-all-layers measurement so far was paced by a 75 Hz panel (13.3 ms a frame), so the paced median can never read under 10 ms there whatever the engine does: latency is the oldest sample a frame consumes, about one panel period plus the GPU work. 10, 11, 15 and 21 each left the absolute target unvalidated for that reason, and none owned it.

21 removed the last engine-side cost it knew of: a stroke sampling all layers now opens in 3.4 to 5.7 ms at the median on 8192², within a frame as active-layer pickup is (2.7 to 4.2 ms). What is left is a measurement, on hardware this machine does not have.

Run `bun run bench/run.ts --wet` on a 120 Hz display (a ProMotion panel, with the browser not capped to 60) and record the table in `docs/design/benchmark.md` beside the 75 Hz ones.

**Blocked by:** [21](21-sampled-artwork-opening-frame.md)

**Status:** wontfix (2026-10-12: no 120 Hz display to measure on; reopen if one becomes available)

- [-] The wet sweep is recorded from a 120 Hz display, with the panel rate the bench saw
- [-] The paced median pen-to-pixel of the wet and "wet, all layers" rows at 8192² is under 10 ms, or the rows that miss are named and given a ticket
- [-] The benchmark document's standing "re-run on a 120 Hz display" notes point at the result
