# 21: Bleed reach for large brushes

**What to build:** Broaden pigment mixing inside already-wet paint for large brushes. Today the four-neighbour, half-resolution simulation has limited reach in document pixels; a transition that suits a 100 px brush looks tight under a 500 px brush. This is not a request for more outward bloom onto dry paper.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Dependency:** the fluid brushes milestone's architecture update ([14](14-architecture-document-catches-up.md)) is done.

**Status:** experiment complete — candidate rejected; needs a cheaper design before further implementation. Feature/story remains open, not done. Default behaviour is unchanged; no production cap/curve or acceptance thresholds have been approved.

**Branch:** `fluid-brushes/large-brush-bleed-reach-experiment` (PR targets `dev`; this delivers experiment infrastructure/evidence, not the finished feature).

**PR:** [#118](https://github.com/nikhil-sharma-b/velura/pull/118) — experiment only; feature is not closed by this PR.

**CI:** [run 38891095072](https://github.com/nikhil-sharma-b/velura/actions/runs/38891095072) green: static, unit, build, all eight browser shards and required `ci` check passed. PR remains open for review; not merged.

## Completed experiment checkpoint

- [x] Align intended behaviour and performance/quality guardrails through grilling.
- [x] Screen an isolated CPU transport reference and implement an opt-in GPU candidate with local scale metadata.
- [x] Capture repeatable 100/250/500 px engine comparison images and measure available-hardware cost plus real-time progress.
- [x] Record rejection: 64-tile cost 1.598 → 5.622 ms/step; delivered painting steps 78 → 23. Keep candidate disabled.
- [x] Resolve standards/spec review findings and pass final validation: 1,542 unit and 877 browser tests, plus typecheck/lint/formatting.
- [ ] Agree a materially cheaper design and repeat the experiment gate. Do not relax the guardrails or close the feature because the experiment is complete.

## Agreed behaviour

- Improve reach smoothly with brush diameter, with an upper bound. Seek meaningful relative improvement, not exact scale invariance or whole-wash homogenization.
- Preserve existing presets and small-brush behaviour, with roughly 150 px **diameter** as the initial preservation range, not a hard switch. Use the existing Bleed control; add no artist-facing setting.
- Keep scale local to where a large brush actually wetted paint. Small additions inherit the local larger scale without reducing it while that area remains wet. Do not instantly propagate a maximum throughout a connected wash, across dry gaps, or to unrelated marks.
- Track brush-width provenance, not the bounding-box size of a long stroke. Existing tile-allocation bodies are not wet-pixel connectivity: empty allocation rings and separate marks in one tile must not share scale merely through bookkeeping.
- Keep current simulation resolution, water/bloom behaviour, and drying semantics. Do not buy reach by extending wet lifetime or visibly sacrificing fine detail, edge quality, granulation, or paint character. Some suspended pigment softening is the intended mixing, not permission for indiscriminate blur.
- Retain the GPU budget and post-presentation scheduling protections. Measure actual cost and delivered progress; keeping the budget constant does not prove unchanged performance.

## Experiment gate

Start with conservative, bounded longer-range **pigment-only** exchange at the existing field resolution. This is a candidate, not an approved shipping method. A coefficient-only increase is not sufficient without proving donor conservation alongside water advection.

1. Establish a reproducible baseline and an isolated transport reference. Supply known local scale in fixtures to distinguish transport quality from metadata implementation. CPU/reference results are screening evidence only, not engine visuals or GPU measurements.
2. Compare a bounded multiradius candidate against the baseline. Prove nonnegative pigment and donor conservation; jointly account for advective/local outflow in the engine. Symmetric pair conductance must remain symmetric when local scales differ.
3. Check wet and selection continuity along each long link, not just its endpoints. Reject barrier leakage, grid lobes, abrupt stride transitions, and detail-erasing shortcuts.
4. If the reference survives, integrate an experimental GPU path plus local scale metadata and compare engine output. Cover metadata in undo/redo/cancel, wet history, drying and slot reuse.
5. Review side-by-side engine images and measured GPU cost with the user. Agree the reach cap, scaling curve, numeric visual targets, and acceptable cost/progress thresholds **before** making a shipping decision. If the candidate fails, record that result; do not silently relax the guardrails.

## Acceptance criteria

- [x] Design aligned through grilling and story rewritten with an explicit experiment gate.
- [ ] Record baseline and candidate evidence for blue/yellow wet strokes at 100, 250, and 500 px diameter, identical fluid settings and equal simulation steps. Use ordinary water levels to avoid bloom confounding the comparison.
- [ ] Show the 100 px result is effectively unchanged; larger strokes have a visibly broader relative transition than baseline while distinct colour regions remain. Agree numeric targets from engine images, not a synthetic reference alone.
- [ ] Check real-time painting as well as fixed-step comparisons: wider mixing must not merely arrive later because the candidate runs fewer steps.
- [ ] Check a small addition to a large wash, reversed painting order, unrelated marks within one tile, and marks whose allocation rings touch. Local scale must not introduce cross-region influence.
- [ ] Check thin dry slits, selection holes/feathers, blotted barriers, tile seams and canvas edges. Bleed zero and the small-brush range preserve existing behaviour.
- [ ] Check fine suspended/deposited detail and granulation, conservation/nonnegativity, drying/settling, hold/pause, undo/redo/cancel, and slot reuse.
- [ ] Measure sparse and 64-wet-tile GPU step cost, delivered/skipped steps, and painting responsiveness against the current baseline on available hardware. Record device and display; agree thresholds at the experiment review.
- [ ] User reviews visual/performance evidence and approves a shipping design, cap, and measurable thresholds; otherwise record the failed candidate and next decision.
- [ ] Only after approval: ship the selected implementation, regression tests, and architecture/benchmark documentation.

## Boundaries

- [22](22-each-body-keeps-its-own-brushs-rates.md) owns independent rate ownership. Existing last-brush global rates remain unchanged here; the isolation requirement is **no new scale-induced influence**, not a promise that switching rate settings cannot affect other wet paint.
- [33](33-a-large-fluid-brush-at-8192-settles-under-the-pen.md) owns capacity/settling stalls. Do not increase the 64-slot limit or fold that repair into this story. Record a dependency if experiments demonstrate one.
- No new bloom/front-softening work. No unavailable-display measurements or follow-ups.

## Experiment record

See `../experiments/bleed-reach/README.md` for the isolated transport experiment, its limitations, commands and results. None of its output is shipping evidence on its own.

GPU experiment and reproducible evidence: [`docs/design/experiment-bleed-reach.md`](../../../docs/design/experiment-bleed-reach.md) (repository-root path; tracked). On the measured 75 Hz setup, the final post-review run's 64-tile median cost grew from 1.598 to 5.622 ms/step. In comparable paced painting, delivered steps fell from 78 (80 pen-down ticks) to 23 (79 ticks), despite similar presentation latency. This fails the agreed real-time-progress guardrail. Do not enable the candidate or mark this story complete. `bun run bench --fluid-reach` reproduces the comparison; engine tests save 100/250/500 px comparison PNGs. Remaining visual/lifecycle checks are listed in the tracked experiment report.
