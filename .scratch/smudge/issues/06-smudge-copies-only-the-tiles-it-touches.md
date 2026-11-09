# 06: Smudge copies only the tiles it touches

**What to build:** A smudge stroke keeps a copy of the whole layer from before its first dab, so a cancelled stroke can be put back. The copy is the size of the document, not of the stroke: at 8192² it is a 512 MiB texture and costs about 19 ms on the frame the stroke opens in (`docs/design/benchmark.md`, "Smudge: the layer copy at stroke start"), which is more than a frame. Only the region the dabs reach is ever restored, so the copy can be taken tile by tile as the stroke first touches each one, and the opening frame stops paying for the document.

Deferred from [01](01-smudge-smears-paint.md), which measured the cost and left it as it is. It matters more once the dab can be large (02).

**Blocked by:** None

**Status:** done

- [x] A smudge stroke's opening frame costs no more on an 8192² document than on a small one, by `bun run bench/run.ts --smudge`, and the result is recorded with the benchmark results
- [x] A cancelled smudge stroke still leaves the layer unchanged, however many tiles it crossed
- [x] No pixel is read back while the pen is down
- [x] Smudge picks the frame of a multi-frame tip as the brush would, rather than always its first (01 draws frame 0)
