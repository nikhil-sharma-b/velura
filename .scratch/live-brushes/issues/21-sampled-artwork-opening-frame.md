# 21: Sampled artwork opening frame

**Status:** completed (120 Hz validation carried to follow-up 25; the first sampling stroke's worst frame to 26)

Follow-up to completed implementation ticket 15. Sampling all layers uses a pen-down snapshot of visible linear artwork. Steady drawing clears the D30 throughput target, but a full document-sized freeze adds opening latency at 8192²: 16.4–16.6 ms median, 40.8–42.1 ms worst on Apple M4, versus 2.9–3.5 ms median for active-layer pickup. A simple one-surface GPU-copy path is already in place; later strokes include the active paint and still need full composition. Measurements are in `docs/design/benchmark.md`.

- [x] Avoid the document-sized opening cost while retaining the recorded frozen-source semantics, or explicitly revise and test the source decision. (Held at the median; the worst opening frame, the first stroke to sample, is [26](26-first-sampling-stroke-opens-late.md). The source is narrowed in one respect, recorded in architecture §6.2: another layer edited in mid-stroke would show in chunks not yet reached.)
- [x] Preserve visible-stack masks, groups, opacity, blend modes, clipping and layers above the target.
- [x] Keep writes and undo/cancel backups confined to the active layer, with zero painting readbacks.
- [-] Run the wet sweep and validate the absolute under-10-ms pointer-to-pixel target on a 120 Hz display. (Sweep run twice and recorded on the 75 Hz display; the 120 Hz validation needs hardware and is [25](25-wet-sweep-on-a-120-hz-display.md).)

## Implementation

On `live-brushes/sampled-artwork-opening-frame`. The frozen-source decision stands and is not revised: the picture is still the artwork at pen-down, but it is flattened a 1024 px chunk at a time, each before the first dab that reads there, into 8 MiB pages (sixteen kept between strokes). A dab reads at least where it writes and only the stroke's layer changes in flight, so a chunk is always frozen before the stroke has touched it. A third, windowed compositor flattens the chunks with the same mask, group, opacity, blend and clip code as export. The 512 MiB document-sized snapshot is gone. Architecture §6.2 records it.

Median opening frame at 8192²: 3.4–3.5 ms at 64 px and 5.5–5.7 ms at 512 px (16.6 and 16.4 ms before); zero painting readbacks. The worst opening frame, the first stroke to sample, is 32.8–37.9 ms and is carried to [26](26-first-sampling-stroke-opens-late.md).
