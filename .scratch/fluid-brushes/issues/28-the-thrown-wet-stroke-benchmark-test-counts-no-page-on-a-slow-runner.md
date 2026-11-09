# 28: The thrown wet stroke benchmark test counts no page on a slow runner

**What to build:** `tests/browser/benchmark.spec.ts:209`, "a wet stroke thrown wide keeps its cancel pages for the stroke after it", expects one or two allocations made with the pen down. On PR #102 ([27](27-browser-shard-2-runs-near-its-time-limit.md)) it counted none on three CI runs of five: failed both attempts on two, failed once and passed on retry on a third. It took 50 to 59 seconds each time. On the five CI runs before PR #102 it passed. The first of the failures was on a commit that changed only the reporter, so the split of 27 did not bring it.

What is known: the benchmark driver (`bench/driver.ts`) counts `createTexture` and `createBuffer` only between `setPenDown(true)` and `setPenDown(false)`, and it paces the pen in real time. The test's own comment says a page made as a stroke's tail lands, the pen already up, is not counted. What is not known: whether that is what happens on the slow runs, that is, whether the software GPU draws no frame at all inside the pen-down window so that every page is made after it.

Either the test should ask its question in a way that does not depend on a frame landing before the pen lifts, or the driver should count a stroke's allocations up to its last frame.

**Blocked by:** nothing

**Status:** done

- [x] Why the count is zero on a slow runner is found, not guessed
- [x] The test passes on a slow runner without accepting a count of zero for a run that made no page at all
- [x] It still fails if every stroke makes its own second page

**What was found:** a page is made in the frame whose dabs first need it, and the driver counted it only if that frame was drawn before `pointerup`. Run in a Linux container on SwiftShader with two cores, the frames of a stroke are seconds apart: the second page was made 0.1 to 1.1 seconds after the third stroke's pen-up on five runs of seven, the count one where it is two on a real GPU. The first page is made in the first stroke's second to fourth frame, 0.1 to 0.6 seconds after pen-down there, and that stroke's pen is down for 0.6: with three specs on one machine the frame fell 0.3 seconds after pen-up. Both pages late is the zero. The zero itself was not seen in one run, each page late was.

**What was built:** the driver counts a second number, `strokeAllocations`, from each pen-down to the frame the stroke's tail lands in, history's readback buffer left out; `allocations` is as it was, so the recorded tables stand. The test asks for exactly two by that count.

The test as it stood did not fail when every stroke trimmed back to one page: with seed 3 only the third stroke outgrows a page, so two were made either way. It is seed 10 now, whose second and third strokes both do: two pages kept, three when trimmed, and the test fails on three.
