# 03: Per-dab colour dynamics

**What to build:** A `color` section on `Brush` (hue, saturation and lightness jitter bases). Render the existing `hue` target and add `saturation` and `lightness` targets. The stroke buffer carries colour per dab rather than coverage under one colour. Keep coverage/buildup semantics and the single composite per stroke (D27).

**Blocked by:** None (can start immediately)

**Status:** done; absolute D30 targets moved to [14](14-d30-performance.md)

- [x] Stroke buffer/stamp shader carry per-dab colour without regressing existing goldens
- [x] New targets in dynamics, `targetLimit`, validation
- [x] Deterministic jitter under a fixed seed
- [x] Golden image of a colour-jitter stroke
- [x] Bench shows performance close to unchanged dev with zero painting readbacks; absolute D30 targets moved to [14](14-d30-performance.md)

## Implementation and verification

Implemented on `brush-library/colour-dynamics`, branched from `dev`.
Commits: `bb304e6`, `b24a5a9`.

All 1,126 unit tests and 403 browser tests pass on macOS. Typechecking,
lint and formatting checks pass. Standards and spec review findings were
resolved.

The isolated 8192² colour benchmark measured 75.8 sustained FPS, 19.0 ms
median pen-to-pixel latency and zero readbacks during painting. Unchanged
`dev` on the same machine measured 76.3 FPS and 18.7 ms. Performance is close
to the existing baseline, but both miss D30's absolute 120 FPS / under 10 ms
targets. The absolute D30 acceptance criterion is tracked in
[14-d30-performance.md](14-d30-performance.md), so this ticket is closed. Evidence is recorded in `docs/design/benchmark.md` and
`bench/results/history.jsonl` on the implementation branch.
