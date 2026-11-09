# 31: The fluid look is tuned with a pen

**What to build:** [12](12-built-in-fluid-brushes.md) set the engine constants and the four built-in brushes from pictures read back through the engine, drawn with a mouse at one pressure. The PRD asks for the look to be tuned on the real engine with a pen. Paint with each of the four, by hand, and move what is wrong.

**Blocked by:** [12](12-built-in-fluid-brushes.md)

**Status:** ready-for-human

- [ ] Each built-in has been painted with, with a pen, and its settings and dynamics kept or moved: the pressure curves onto flow, water and size were never felt
- [ ] The rim is judged by eye at the built-ins' `edge` (`MAX_EDGE`, `EDGE_REACH`), and its weakness on a stroke's ends is accepted or fixed
- [ ] Granulation is judged by eye (`MAX_GRANULATION`, now 6): the paper's coarsest grain, eight pixels, still shows as soft blotches at a `granulation` of a half
- [ ] The mottle inside a flooded wash is accepted or tuned (`FLUID_HOLDS`, `SPILL`, `ABSORB`)
- [ ] A stroke drying thinner at its sides and ends, since a dab lays its whole depth of water, is accepted or evened out
- [ ] Tissue and Thirsty brush ([17](17-blotting-wet-paint.md)) have been blotted with, with a pen, over a wet wash: how much each takes (`blot.water`, `blot.pigment`, flow), the Tissue's charcoal tip and turn, and the Thirsty brush's pressure onto flow and size, kept or moved
- [ ] The constants table in the architecture document matches what is left
