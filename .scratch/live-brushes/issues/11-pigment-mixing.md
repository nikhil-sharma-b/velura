# 11: Pigment mixing

**What to build:** A wet brush dragged from blue into yellow passes through green, as paint does. Wet brushes mix with a linear mix in the working space, which is how light mixes: blue and yellow give grey. Replace the mix function (isolated in 02 for this) with a pigment model in the Kubelka-Munk family, as Mixbox does. Mixbox itself is licensed for commercial use, so this is Velura's own implementation: a conversion from working RGB to a small set of pigment concentrations and back, likely through a lookup texture. Smudge moves existing paint and takes the same mix, so a smear between two colours matches a wet brush between them.

Follow-up to the live brushes milestone, not built in it. The fluid brushes milestone needs the same function. Spec: the live brushes PRD in the design docs.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md)

**Status:** completed (implementation; D30 hardware latency validation remains pending as recorded below)

- [x] A wet brush dragged from blue into yellow passes through green
- [x] Mixing a colour with itself returns it unchanged, and mixing with transparency only thins it
- [x] Colours outside sRGB in the P3 working space survive a mix without clipping
- [x] Smudge uses the same mix
- [-] Wet brushes still hold D30 with the model on, by the wet bench sweep
- [x] Whether the model is always on or a per-brush choice is decided and recorded in the architecture document
- [x] Golden images for wet strokes and smudge are regenerated deliberately, with the change called out

## Completion record

Implemented in `live-brushes/pigment-mixing`. Independent six-band Kubelka–Munk approximation, always on for wet deposition/pickup, blenders and smudge. Model, licence research and limitations: `docs/design/pigment-mixing.md`; architecture D41 records the decision.

Typecheck, lint and format pass. Full suite: 1357 unit and 587 browser tests pass, 1 browser skipped. Final isolated wet/pigment rerun: 29 pass. Wet and reservoir goldens deliberately regenerated; new wet and smudge blue/yellow goldens added for both platforms, Linux seeded from Darwin SwiftShader and checked by CI.

**Outstanding hardware validation:** all eight wet sweep rows clear 120 fps (270–909 fps) with zero painting readbacks. The 75 Hz desktop display gives paced p95 14.8–18.8 ms, so the under-10-ms portion of D30 is not established. That acceptance box remains unchecked pending 120 Hz validation; full results and concurrent benchmark caveat are in `docs/design/benchmark.md`. The implementation is complete, not the hardware latency claim.

PR: https://github.com/nikhil-sharma-b/velura/pull/73 (base `dev`). CI is green on `0951af2`: static, unit, production build, all six Linux browser shards and combined `ci` passed. Run: https://github.com/nikhil-sharma-b/velura/actions/runs/38070834343
