# 17: Validate D30 pen-to-pixel latency on a 120 Hz display

**What to build:** Re-run `bun run bench` and `bun run bench --colour` on a
120 Hz or faster display and record the results in `docs/design/benchmark.md`
and `bench/results/history.jsonl`. Ticket 14 brought sustained throughput to
476 FPS at 8192² through a 2560 × 1440 window, but its machine had only a
60 Hz panel, where median pen-to-pixel (16–17 ms) is one panel period plus
under a millisecond of GPU work. If 120 Hz does not land under 10 ms, profile
the paced path: when samples are consumed relative to vsync, and whether the
frame can be submitted later in the period.

**Origin:** Ticket 14's latency and 120 Hz baseline criteria, which need
hardware that machine did not have.

**Blocked by:** A 120 Hz or faster display.

**Status:** wontfix (2026-10-12: no 120 Hz display to measure on; reopen if one becomes available)

- [-] Baseline recorded on a 120 Hz+ display with GPU, browser, refresh, commit and workload
- [-] Ordinary and `--colour` runs reach under 10 ms median pen-to-pixel; p95 reported
- [-] Repeated isolated runs on the same adapter and display
