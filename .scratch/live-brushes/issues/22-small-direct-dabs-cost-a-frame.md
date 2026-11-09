# 22: A small smudge's dabs cost it the frame

**What to build:** 19 measured smudge against the wet spacing floor and left its spacing alone: a dab that drags from the one behind it needs its neighbours within about a third of its radius, or the smear comes out as a comb. So a small smudge still lays a dab a pixel and misses D30 on a large document: at a radius of 4 px on 8192², 21.0 / 42.0 ms median / p95 pen-to-pixel against 15.7 / 19.5 ms at the default size, with four times the dabs.

Spacing cannot buy the frame, so the dab has to be cheaper. A direct dab is a neighbourhood copy and a render pass of its own, a tenth to a sixth of a millisecond mostly in pass overhead (10). Find what a run of small dabs can share: one pass over several dabs whose reads do not overlap what the pass writes, one copy covering a run of dabs, or a pass that carries the drag across the run itself. Whatever it is must leave the smear as it is, pixel for pixel or within what the golden images allow.

Measure with `bun run bench/run.ts --smudge`, the "smudge, 4 px" rows. The tables are in `docs/design/benchmark.md`, "Smudge's spacing floor: measured, and left alone (live brushes 19)".

**Blocked by:** [19](19-smudge-spacing-floor.md)

**Status:** done

**Category:** enhancement

- [x] The "smudge, 4 px" row at 8192² is level with smudge at its default size
- [x] A small smudge's smear is unchanged: not pixel for pixel, and smudge has no golden images to be within; it moved by the rasteriser's rounding and passes every browser spec. Accepted and pinned in [27](27-run-and-render-passes-round-a-dab-differently.md): the two passes share `dabLocal` and `tests/browser/smudge-passes.spec.ts` holds them to the same bits (ticked 2026-10-12)
- [x] No pixel is read back and nothing is allocated per dab while the pen is down
- [x] The benchmark document records the result

**Outcome:** A pass that carries the drag across the run. Consecutive dragging dabs that read within one 256 px square share a compute pass: the region is copied out of the layer, each dab is a dispatch reading the region as the dab before left it and writing it on to a second texture, and the last is copied back. Two copies and a pass for a frame's dabs, where each was a copy and a render pass. A dab whose neighbourhood is over 256 px (a radius past about 80 px), and any wet dab that lays paint, is drawn as before. At 8192² the 4 px row is 13.2–13.4 / 16.3–16.7 ms (21.0 / 42.0 ms in 19), level with smudge at its default size (13.3–13.4 / 16.0–16.8 ms) and with the dry brush; zero readbacks, and the only allocation is the stroke's cancel page. `--smudge` now prints allocations.

The smear is not pixel for pixel what shipped. The compute pass works out where a pixel lies in the dab from the pixel, where the render pass interpolates it across a quad; on the suite's rasteriser that moves under 3% of channels, nearly all by one level of 255 and a few by up to 8, for every smudge under about 80 px and not only small ones. With the render pass given the same position the two agree in every channel, so that is the whole difference. Every smudge, wet-brush and dynamics spec passes unchanged. A blender's dabs go the same way; whether it still needs the wet floor is [23](23-small-blenders-comb.md)'s.


**Completion validation (2026-10-12):** Implementation completed on current
`dev` (`19d3285`) in `live-brushes/small-direct-dabs-frame`. Repeated
`bun run bench/run.ts --smudge`: at 8192², 4 px measured 13.8 / 16.2 ms
median / p95 versus default smudge 13.8 / 16.6 ms, zero readbacks and one
cancel-page allocation. The smear-rounding acceptance item remains explicitly
deferred to ticket 27; completion does not claim pixel identity.


**Completed:** [PR #84](https://github.com/nikhil-sharma-b/velura/pull/84)
targets `dev`. Typecheck, lint, formatting, all 1,373 unit tests and the full
browser suite (637 passed, one skipped) pass locally. Final CI on `252ea6e`
is [green](https://github.com/nikhil-sharma-b/velura/actions/runs/38174142279):
production build, static checks, unit tests, all six browser shards and `ci`.
Separate Standards and Spec reviews completed; the sole partial acceptance
requirement is the documented rounding decision deferred to 27.
