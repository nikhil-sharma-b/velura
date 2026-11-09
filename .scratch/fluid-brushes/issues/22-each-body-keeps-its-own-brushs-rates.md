# 22: Each body keeps its own brush's rates

**What to build:** The step has one evaporation rate and one bleed rate for the whole wet surface, set by the brush last put to it ([02](02-paint-stays-wet-and-bleeds.md)). So a slow-drying wash speeds up the moment a fast-drying brush touches the layer anywhere, and a brush that holds its shape starts to feather when a bleeding one is picked up. The rates should belong to the paint: per body, or per wet tile, with what happens where two brushes meet in one tile decided.

Spec: the fluid brushes PRD in the design docs ("evaporates ... the brush's `drying` sets the rate", "diffuses ... at the brush's `bleed`").

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** follow-up (found while building 02; needs its design agreed before it is ready-for-agent)

- [ ] Design agreed and this ticket rewritten with acceptance criteria
