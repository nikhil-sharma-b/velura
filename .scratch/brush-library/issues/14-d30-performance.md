# 14: Meet the D30 painting performance targets

**What to build:** Profile and improve the interactive painting path to meet
D30: 120 sustained FPS at 8192² and under 10 ms pointer-to-pixel latency.
Measure ordinary painting and per-dab colour dynamics independently. Preserve
stroke compositing (D27), existing goldens, zero CPU readback during painting,
and no per-dab allocation. Prioritise measured bottlenecks rather than lowering
benchmark targets or weakening rendering semantics.

**Blocked by:** None for profiling. Validating the latency target requires a
120 Hz or faster display; the recorded baseline used a 75 Hz display.

**Status:** partial — throughput done; 120 Hz baseline and latency → 17

**Origin:** Ticket 03's absolute D30 benchmark acceptance criterion was moved
here. Colour dynamics itself is complete and performs close to unchanged dev.

## Evidence

Isolated 8192² runs on the same Apple GPU on 2026-10-07:

| Workload | sustained FPS | median pointer-to-pixel | p95 pointer-to-pixel | painting readbacks |
|---|---:|---:|---:|---:|
| Unchanged dev (`d5bffc58`) | 76.3 | 18.7 ms | 24.0 ms | 0 |
| Colour dynamics, bounded 16-bit depth | 75.8 | 19.0 ms | 24.2 ms | 0 |

The initial colour implementation regressed median latency to 62.6 ms. Bounding
the stamp pass and reducing the coverage depth attachment to 128 MiB at 8192²
removed that regression. The remaining absolute target miss exists on dev too.

Evidence and benchmark methodology are in `docs/design/benchmark.md` and
`bench/results/history.jsonl` on `brush-library/colour-dynamics`.

## Acceptance criteria

- [-] Record a reproducible baseline (60 Hz only; 120 Hz → ticket 17) on a 120 Hz or faster display, with GPU,
      browser, display refresh, commit and workload recorded.
- [x] Profile paced latency and unpaced throughput separately; identify and
      address measured CPU, GPU or memory-bandwidth bottlenecks.
- [-] (FPS met at 476; latency → ticket 17) Ordinary painting and `bun run bench --colour` reach 120 sustained FPS
      at 8192² and under 10 ms median pointer-to-pixel latency. Report p95 too.
- [x] Repeated isolated runs support the improvement; compare the same adapter,
      display and workload without concurrent test browsers.
- [x] Zero CPU readbacks during painting and no per-dab allocation; retain the
      separate stroke buffer and one layer composite per stroke.
- [x] Existing unit and browser suites, including colour, coverage/buildup,
      selection, replay and texture goldens, remain green.
