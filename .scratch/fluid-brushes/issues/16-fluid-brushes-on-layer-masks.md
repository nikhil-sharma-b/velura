# 16: Fluid brushes on layer masks

**What to build:** Nothing. A fluid brush on a layer mask keeps painting as the brush otherwise is, a dry brush, as the fluid brushes PRD (story 40) and the architecture document (§6.2, "A fluid brush on a layer mask, and the eraser, ignore `fluid`") already specify.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** none (the fluid brushes milestone, [14](14-architecture-document-catches-up.md), is done)

**Status:** wontfix (2026-10-15: decided against; the dry fallback stays. Reopen only with a use case that clipping fluid paint to a layer does not serve)

## Decision

Three meanings were weighed:

- **Water carries coverage.** The mask's coverage takes pigment's place in the simulation: it bleeds, blooms and dries with a darker edge. Rejected: it needs a single-channel variant of the simulation, a wet mask the compositor applies before it dries, and undo and drying rules for wet masks, which together cost about as much as tickets 02–08. An artist gets the same watercolour-edged reveal by painting fluid paint on a layer and clipping or masking it.
- **Fluid look baked in.** A fluid stroke lays coverage once, with the paper's grain and a wash's edge shape, and has no wet time. Rejected: it looks fluid but does not behave as fluid, which misleads.
- **Nothing new.** Kept. Soft and blended mask edges already come from dry brushes and from wet brushes (D41), which mix mask coverage. Granulation, blooms and a darker edge as a wash dries are pigment effects; on a mask they would read only as coverage noise.

The fallback stays silent: no notice and no brush-panel indicator. Nothing fails, and a dry stroke is what a mask wants. If artists turn out to be confused, an inactive fluid section in the brush panel while a mask is painted gets its own ticket.

The behaviour is already covered: `engine/index.ts` drops `fluid` while `doc.paintingMask` is set, and `tests/browser/fluid-brush.spec.ts` ("a fluid brush on a layer mask paints as the brush otherwise is") and `tests/browser/fluid-settle.spec.ts` ("a fluid brush on a layer mask paints it as a dry brush and wets nothing") test it.

- [x] Design agreed and this ticket rewritten with acceptance criteria
- [x] The architecture document's follow-up row records 16 as decided against
