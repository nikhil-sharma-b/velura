# 10: Tips, dynamics, scatter and colour jitter on fluid dabs

**What to build:** A fluid dab is a full brush dab. Dabs are drawn batched into the wet surface, as the buffered stroke's are, with any tip including multi-frame tips, size, angle and roundness dynamics, scatter and colour jitter. Opacity and flow drive the pigment a dab carries. `water` is a new dynamics target, so pressure, tilt or speed can drive the water a dab lays. The wet spacing floor does not apply.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [01](01-a-fluid-stroke-lays-paint-that-dries-at-once.md)

**Status:** done

- [x] A textured tip lays fluid paint in the tip's shape
- [x] Size, angle and roundness dynamics shape fluid dabs as they shape dry ones
- [x] Scatter and colour jitter reach fluid dabs
- [x] Pressure mapped to `water` lays more water at a hard press, and pressure mapped to opacity lays more pigment
- [x] With no pressure sensor the brush lays its set water and colour
- [x] `blendMode`, `accumulation`, `wetEdge` and `wet` have no effect when `fluid` is set
- [x] The `water` target validates and round-trips in the dynamics graph
- [x] Dabs are batched: the cost of a frame's dabs is recorded for [13](13-fluid-brushes-hold-d30.md)

**Not in this ticket, by decision:** grain on fluid dabs beyond the paper of [07](07-paper-and-granulation.md).
