# 05: A wash larger than the wet tile limit keeps painting

**What to build:** There are 64 wet tile slots. When a dab needs a slot and none is free, the body with the earliest drying deadline is settled to make room, and the stroke carries on. The brush never refuses to paint and no dab is dropped.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] A stroke that reaches more tiles than there are slots lays paint along its whole length
- [x] The paint settled early to make room equals what was on screen at that moment
- [x] The body being painted into is the last candidate to be settled
- [x] Field memory never exceeds the 64-slot allocation
- [x] The limit is one named engine constant, which [13](13-fluid-brushes-hold-d30.md) confirms or moves

**Not in this ticket, by decision:** raising the limit by simulating coarser under large brushes ([21](21-bleed-reach-for-large-brushes.md)).
