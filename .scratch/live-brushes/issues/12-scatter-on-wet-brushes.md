# 12: Scatter on wet brushes

**What to build:** A wet brush with scatter throws its dabs around the path and each one mixes with the paint it lands on. Until now a wet brush ignores its scatter settings: before the reservoir a wet dab needed a single dab behind it to drag from, which scattered dabs do not have. With the reservoir (07) a dab trades paint with whatever it lands on, so scatter can apply. Decide here whether scattered dabs share the one reservoir, in the order drawn, or each takes a clean share of it.

Follow-up to the live brushes milestone, not built in it. Spec: the live brushes PRD in the design docs.

**Blocked by:** [07](07-brush-reservoir.md)

**Status:** done (the 512 px wide-throw row was closed through 20, 24 and [29](29-a-large-wet-dab-costs-half-a-millisecond.md))

- [x] A wet brush with scatter places its dabs as the same brush would dry, under the same seed — each step's dabs are thrown identically; the steps are further apart than the dry brush's where the wet floor times the count exceeds the brush's own spacing
- [x] Each scattered dab mixes with the paint it lands on
- [x] The scatter dynamics target reaches a wet dab
- [x] Scatter count multiplies wet dabs, so the wet bench gains a scattering brush and holds D30 — the bench has the rows and the 64 px brush holds; the 512 px brush thrown four radii missed on the frame a stroke opens in, and was closed in [29](29-a-large-wet-dab-costs-half-a-millisecond.md) (opens in 4.2 ms, p95 17.1 to 17.2 ms, about a millisecond over the unscattered rows; ticked 2026-10-12 on 29's reading). The under-10-ms half of D30 wants a 120 Hz display, [25](25-wet-sweep-on-a-120-hz-display.md)
- [x] How scattered dabs use the reservoir is recorded in the architecture document

**Outcome:** Scattered dabs share the one reservoir, in the order drawn; a clean share each would need a reservoir per dab and would stop paint passing from one dab to the next. A blender has no reservoir and does not scatter. Unfloored, a 64 px brush at count 16 fell 140 ms behind the pen at 8192², so the wet spacing floor is now multiplied by the scatter count (blenders excepted), which brings it level with the unscattered floor row. The 512 px brush thrown four radii still opens a stroke in 192 ms: that is the cancel backup reaching fresh tiles, not the dab count, and is ticket 20. Numbers in `docs/design/benchmark.md`.
