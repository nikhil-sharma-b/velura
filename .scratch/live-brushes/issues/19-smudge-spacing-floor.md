# 19: Smudge's spacing floor is still a pixel

**What to build:** 10 found that a direct stroke's cost is its dabs, not their pixels: a tenth to a sixth of a millisecond each on the benchmark's GPU, however small. Wet brushes, blenders included, are now held to a spacing floor that keeps the dabs in a frame inside D30 (four pixels, or a sixteenth of the radius). Smudge was left alone, by 10's own acceptance criterion that its results not move. Its spacing is a quarter of its radius, never under a pixel, so a smudge of radius under 16 lays dabs closer than the wet floor, and at radius 4 lays one every pixel: some thirty in a 120 Hz frame at the benchmark's hand speed.

Decide whether smudge takes the wet floor (`wetSpacingFloor` in `engine/brush/brush.ts`), and if it does, what that does to how far a small smudge carries paint, since each dab hands on a share of what the last brought and fewer dabs carry less far.

Measure first: `bun run bench/run.ts --smudge` runs smudge at its default radius only. It would need a small-radius row.

Spec: the live brushes PRD in the design docs; `docs/design/benchmark.md`, "Wet brushes (live brushes 10)".

**Blocked by:** [10](10-wet-brushes-hold-d30.md)

**Status:** done

**Category:** enhancement

- [x] `--smudge` has a small-radius row
- [x] The decision and its numbers are in the benchmark and architecture documents
- [x] A small smudge holds D30 at 8192²: not by spacing; done in [22](22-small-direct-dabs-cost-a-frame.md), where the 4 px row is level with smudge at its default size (13.8 / 16.2 ms against 13.8 / 16.6 ms; ticked 2026-10-12)

**Outcome:** Smudge does not take the wet floor. Measured, a 4 px smudge misses D30 at 8192² (21.0 / 42.0 ms median / p95 against 15.7 / 19.5 ms at the default size) and the floor would hold it (15.6 / 19.3 ms), but at four pixels the smear is a comb: coverage alternating 0.82 / 0.51 at a radius of 4 px and 0.46 / 0.01 at 2 px. The premise that fewer dabs carry less far was half right: about a third less paint is carried at 4 px, and unevenly. Caps at a half and a third of the radius were tried; the first ripples between 5 and 10 px, the second saves only a quarter of the dabs. A browser spec now holds a small smudge's smear to thinning only. The miss stands, recorded, and goes to [22](22-small-direct-dabs-cost-a-frame.md). Blenders, which are held to the floor, comb the same way: [23](23-small-blenders-comb.md).
