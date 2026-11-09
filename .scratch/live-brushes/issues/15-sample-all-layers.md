# 15: Sample all layers

**What to build:** With a "sample all layers" option on, a wet brush or Smudge picks up from the composited picture and writes to the active layer, so an artist can blend on a new empty layer above a painting without touching it. Today both read the active layer alone. The difficulty is the source: the compositor's caches deliberately do not rebuild while painting, and the active layer is changing under the brush, so each dab needs the picture beneath it with the active layer as it is now. Decide whether that is the cached layers below plus the live active layer, or a snapshot taken at pen-down.

Follow-up to the live brushes milestone, not built in it. The smudge milestone deferred the same option. Spec: the live brushes PRD in the design docs.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md)

**Status:** completed (implementation; D30 opening-frame acceptance carried to follow-up 21)

- [x] A setting, off by default, makes a wet brush pick up from every visible layer
- [x] With it on, a wet stroke on an empty layer above a painting carries the painting's colours, and the layers below read back identical
- [x] Hidden layers are not sampled; layer opacity, blend modes, masks and groups are respected in what is sampled
- [x] The same setting is available to Smudge
- [x] What the source is while the stroke is in flight is decided and recorded in the architecture document
- [-] Full D30 acceptance: throughput and zero painting readbacks pass the wet sweep; the document-sized opening cost remains in [21](21-sampled-artwork-opening-frame.md), and 120 Hz latency validation remains pending.

## Implementation

Completed on `live-brushes/sample-all-layers`. The shared default-off session setting freezes the visible linear artwork at pen-down for wet pickup and Smudge/blenders, while deposition reads and writes only the live active layer. Masks retain coverage-only sampling. Architecture §6.2 records source semantics and memory costs. Browser regressions cover empty-layer pickup, unchanged ground, undo/redo, hidden layers, opacity, masks, groups, layers above the target and multiply blending. The studio control was checked for default-off behavior and shared wet-brush/Smudge state.

Verification: 1,361 unit tests, all 46 wet-brush browser tests, and the final 8 new regressions pass locally; typecheck, lint and formatting pass. Standards and Spec reviews have no functional findings. The complete wet bench sweep records 434–454 fps at 8192² with zero painting readbacks and comparable steady-stroke latency. Full D30 acceptance is not claimed: freezing the picture adds 16.4–16.6 ms median opening cost, and the 75 Hz display cannot validate the absolute 120 Hz latency target. Follow-up 21 owns the opening optimization; the benchmark document records all rows.

PR: https://github.com/nikhil-sharma-b/velura/pull/78 (base `dev`)
CI: https://github.com/nikhil-sharma-b/velura/actions/runs/38106277654 — green on `e23a877`: production build, static checks, unit tests, all six browser shards (620 passed, one existing skip), and aggregate `ci`.

Latest dev scatter changes integrated in `e23a877`; typecheck, lint, formatting, all 1,364 unit tests and all 73 combined wet-brush/handling browser tests pass locally. Integration Spec review has no findings.
