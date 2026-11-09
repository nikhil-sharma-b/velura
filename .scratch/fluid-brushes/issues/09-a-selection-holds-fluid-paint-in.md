# 09: A selection holds fluid paint in

**What to build:** A selection clips what a fluid dab lays and also stops flow: its coverage multiplies water flow, dampness and pigment diffusion in the step. Paint pools against the selection's edge and does not cross it, so a selection works as masking fluid.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] A wash laid across a selection edge changes no pixel outside the selection, wet or settled
- [x] Paint is darker against the selection's edge than in the open wash
- [x] A feathered selection lets proportionally less through
- [x] A bloom does not cross the edge
- [x] Changing or clearing the selection while paint is wet settles it first, or the ticket states the rule it chose and tests it
- [x] Paint beside the selection is not dragged in

**The rule chosen for a selection changed while paint is wet:** the paint settles first, under the selection it was laid in, as one step before the selection's own. This holds for every way the selection changes: the commands, and a selection tool's drag, which dries the paint as it begins to outline something. Tested in `tests/browser/fluid-selection.spec.ts`.

**How it is built, where it differs from the wording above:** the selection clips a dab in the pour, not in the dab pass, so the dab pass and its instances are unchanged. The wet fields are half resolution and shown filtered, so the glaze function also shows no wet paint on a pixel the selection leaves out altogether; without that a cell at the edge shows a pixel past it. "Paint beside the selection is not dragged in" is tested with paint that dried against the edge as the selection turned about, since by the rule above none can be wet there.

**Pooling is the brush's `edge`:** paper the selection leaves out is never damp, so the selection's edge dries first as a wash's own rim does and pigment gathers against it. A brush with no `edge` is held in but dries flat against the selection, as it does at its own rim; the test paints with `edge` at one.

**Left as it is:** the step reads the selection five times a cell whether or not anything is selected (a one-texel texture stands in for none); the benchmark ticket ([13](13-fluid-brushes-hold-d30.md)) measures the step. The new spec has no entry in `tests/browser/shard-weights.json`: weights are taken from CI's log, and an unweighed spec counts as the mean.
