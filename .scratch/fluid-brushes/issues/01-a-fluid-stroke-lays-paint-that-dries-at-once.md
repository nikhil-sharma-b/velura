# 01: A fluid stroke lays paint that dries at once

**What to build:** A raster brush can carry an optional `fluid` setting on its rendering (five numbers, zero to one: `water`, `drying`, `bleed`, `edge`, `granulation`), exclusive with `wet`. A stroke with such a brush goes through a third stroke renderer: its dabs lay water and pigment into a **wet surface** belonging to the active layer, held on sparse **wet tiles** on the document's tile grid at half resolution, and shown on screen composited inside the layer by the glaze function. Nothing simulates yet: at pen-up everything wet settles into the layer's tiles through the same glaze function and the wet tiles are freed.

This is the tracer bullet. It proves the brush model, the third stroke renderer, the wet fields and their slots, the present pass, glaze, and settle as one history entry, before anything moves. Only `water` and the pigment a dab carries have an effect so far; a plain round tip is enough.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A brush with `fluid` set validates and round-trips through the brush model; `fluid` and `wet` together are rejected; a brush with neither is unchanged
- [x] A fluid stroke on an empty layer lays the current colour; pixels read back through the engine facade show it
- [x] The frame shown while the pen is down and the pixels read back after pen-up are the same picture
- [x] A fluid stroke over existing paint glazes it: yellow over blue reads green and darker, and the paint beneath is otherwise unchanged
- [x] Only the active layer changes; the layer's opacity, blend mode and mask apply to the wet paint as to the settled result
- [x] No tile changes while the pen is down; settle is one history entry and one undo removes the stroke
- [x] A stroke crossing tile borders shows no seam
- [x] Dry brushes, wet brushes and smudge pass their specs unchanged
- [x] A golden image of one fluid stroke, on darwin and linux, with the linux baseline committed in this ticket (linux baseline taken from the failed CI shard's artifact on PR #94: the "Update Linux snapshots" workflow is not on the default branch and cannot be dispatched)
- [x] The architecture document's §6.2 names the third stroke renderer and the wet surface

**Not in this ticket, by decision:** any simulation ([02](02-paint-stays-wet-and-bleeds.md)); tips, scatter, jitter and dynamics ([10](10-tips-dynamics-scatter-and-colour-jitter-on-fluid-dabs.md)); the editor ([11](11-fluid-in-the-brush-editor.md)); paper grain ([07](07-paper-and-granulation.md)).
