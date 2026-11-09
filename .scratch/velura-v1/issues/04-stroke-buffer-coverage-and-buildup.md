# 04: Stroke buffer with coverage and buildup

**What to build:** A single stroke that crosses over itself reads as one flat mark on brushes where that is correct — a marker, an airbrush — and builds up where that is correct, as wet and dry media do. The stroke composites into the layer once when the pen lifts, at the stroke's opacity.

Without this, overlapping stamps darken each other on every brush, which is wrong for a large part of any realistic brush library.

**Blocked by:** 03

**Status:** done

- [x] A stroke renders into its own buffer covering the stroke's region, not directly into the layer
- [x] The buffer composites into the layer once, when the stroke ends
- [x] Each brush declares whether stamps take maximum coverage or accumulate
- [x] A self-overlapping stroke on a coverage brush shows no darkening at the crossing
- [x] A self-overlapping stroke on a buildup brush does darken at the crossing
- [x] Stroke opacity applies to the whole stroke, not per stamp
- [x] The buffer supports discarding the most recently added stamps, so predictive input can be added later
- [x] Golden images cover both accumulation modes over a self-crossing stroke
