# 02: Scatter rendering

**What to build:** Add a `scatter` section to `Brush` (amount in dab radii, count per spacing step, axes: across | both). The stamp pass offsets and multiplies dabs accordingly, and the existing `scatter` dynamics target scales the amount. Defaults reproduce today's output exactly.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Model + validation + migration default
- [x] Deterministic per-stroke seed; unit tests for placement
- [x] Coverage/buildup semantics preserved (D27)
- [x] Golden image of a scattered stroke (darwin committed; linux baseline comes from the "Update Linux snapshots" workflow once the branch is pushed)
- [x] Bench: dense scatter stays within D30 (`bun run bench/run.ts --scatter`: ×16 dabs adds <0.2 ms/frame, no readbacks; see docs/design/benchmark.md. The absolute 120 fps gap shared with the plain brush is 14-d30-performance.md)
