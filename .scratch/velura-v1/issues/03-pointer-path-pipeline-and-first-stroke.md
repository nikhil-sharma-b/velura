# 03: Pointer path pipeline and first stroke

**What to build:** The artist draws on the canvas and a smooth mark appears under the pen with no perceptible delay. Fast strokes do not gap and slow strokes do not blob — spacing is even regardless of drawing speed. A smoothing control lets an unsteady hand draw clean long curves, and setting it to zero restores raw unfiltered marks.

Stamps are plain round dabs at fixed size and opacity; expressiveness comes in later tickets. This is the first ticket where the tool is actually usable, and the first exercise of the direct-test tier.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Every pointer sample is captured, including all coalesced samples from high-frequency styluses
- [ ] Samples are consumed once per animation frame from a buffer, not handled synchronously per event
- [ ] The path is interpolated as a smooth curve through the sampled points
- [ ] Stamps are placed by arc length, so spacing is independent of drawing speed
- [ ] A stabilizer smooths the stroke, with adjustable strength and a true zero setting
- [ ] Resampling and the stabilizer are tested directly as functions, with fast and slow synthetic strokes resampling to the same spacing
- [ ] No allocation occurs inside the per-frame stroke path
- [ ] Drawing never touches React state; the engine owns the frame until the stroke ends
