# 07: Selection mask with rectangle and ellipse selection

**What to build:** Introduces the document-level selection: a tiled single-channel GPU mask with marching ants rendered in the display pass. Rectangle and ellipse tools (shift for square/circle), select all, deselect, invert. Selection changes are undoable and exposed in the snapshot.

**Blocked by:** 01

**Status:** done

- [x] Selection mask tiled at document resolution; empty regions cost nothing
- [x] Rectangle and ellipse selection with constrain modifier
- [x] Marching ants drawn from mask edge, never written to layers
- [x] Select all, deselect, invert commands
- [x] Snapshot exposes selection presence and bounds
- [x] Selection changes undo/redo
- [x] Selection persists across layer switches
- [x] Facade golden images of mask shapes

**Note (GPU storage):** The mask is tiled and sparse on the CPU. On the GPU it is one canvas-sized `r8unorm` texture, held only while a selection exists, and only changed tiles are uploaded. This matches how layers are held today. Real GPU tiling is deferred to the per-layer sparse atlas work (D-6.1, see `engine/gpu/renderer.ts`) and is out of scope for 08.
