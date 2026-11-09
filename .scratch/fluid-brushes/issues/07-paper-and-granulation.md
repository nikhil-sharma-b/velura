# 07: Paper and granulation

**What to build:** One built-in procedural paper height texture, an engine constant, tiled across the document and shared by every fluid brush. Pigment deposits faster in the paper's valleys by the brush's `granulation`, a little deposited pigment lifts back while water stands on it, and paper relief nudges where water sits. Because the simulation's grain is coarse at half resolution, the glaze function also modulates deposited pigment by the paper at document resolution, on screen and at settle alike.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] A dried wash with `granulation` up shows more pigment in the paper's valleys than on its peaks
- [x] With `granulation` at zero a wash dries without speckle from the simulation
- [x] Two washes from two different fluid brushes granulate into the same paper
- [x] The grain is at document resolution when zoomed in, not at the simulation's
- [x] Settle still equals the last wet frame
- [x] The paper texture is created once with the renderer
- [x] The architecture document names the paper and where it is read

**Not in this ticket, by decision:** paper chosen per document ([15](15-document-level-paper.md)).
