# 27: The run pass and the render pass round a dab differently

**What to build:** 22 draws a run of dragging dabs in one compute pass, which works out where a pixel lies in the dab from the pixel itself. The render pass a larger dab and every wet dab is still drawn by interpolates that position across the dab's quad. The arithmetic is otherwise the same, so the two agree to the rasteriser's rounding and no closer: on the suite's software rasteriser, under 3% of channels of a smudged picture moved, nearly all by one level of 255 and a few, in small clusters, by up to 8 (the table is in `docs/design/benchmark.md`, "A run of dragging dabs shares a pass (live brushes 22)"). With the render pass given the worked-out position the two agree in every channel; that was checked by hand and nothing in the tree holds it.

Three things follow, and none was 22's to settle:

- 22 asked that the smear stay "pixel for pixel or within what the golden images allow". It is not pixel for pixel, and smudge has no golden images. Accept the rounding, or say what bar a smear is held to.
- A smudge under a radius of about 80 px goes through the compute pass and a larger one through the render pass, and a blender whose size dynamics take a dab across that limit changes path in mid-stroke. Giving `fragmentMain` in `engine/shaders/smudge.ts` the same worked-out position makes the two identical, and moves every wet brush's pixels by the same rounding.
- What made a few pixels move by 2 to 8 levels where the rest moved by one was not found.

**Blocked by:** [22](22-small-direct-dabs-cost-a-frame.md)

**Status:** done

- [x] The rounding 22 introduced is accepted or undone, and the decision is in the benchmark document
- [x] A test holds the compute pass and the render pass to the same smear, or the render pass is given the compute pass's position and they are one
- [x] The clusters that moved by more than a level are explained

**Done (2026-10-12):** The rounding is accepted and the render pass is given
the compute pass's position: `fragmentMain` and the run both ask `dabLocal`
(`engine/shaders/dab-local.wgsl`), and the render pass's quad is drawn a pixel
wide of the dab with the fragment saying where the dab ends. The clusters
were the dab's rim: the rasteriser snaps a quad's corners to its own grid,
and a hundredth of a pixel of position is levels of coverage where the rim
falls off in one pixel. `tests/browser/smudge-passes.spec.ts` holds the two
passes to the same bits. The decision and the measurements are in
`docs/design/benchmark.md`, "The run pass and the render pass are one smear
(live brushes 27)".
