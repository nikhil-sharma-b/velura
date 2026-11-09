# 02: A wet brush lays and drags paint

**What to build:** The artist opens the brush editor, turns on a new "wet" toggle for a raster brush, and paints: the brush lays the current colour and drags the paint already on the layer along with it, so a stroke across two colours blends them. This is the tracer for the milestone, cut thin through every layer: the brush model gains an optional wet setting holding a pickup amount (absent means a dry brush, drawn as today), it is stored and synced with the brush, the editor has the toggle, and the engine draws a wet stroke.

A wet dab is the smudge dab with a colour term: each pixel is mixed towards the pixel one dab's travel behind it by pickup, then towards the brush colour by flow. Smudge and wet brushes therefore share one pass, with smudge as the flow-zero case; smudge stays its own tool. A wet stroke goes through the direct stroke renderer (01), not the stroke buffer. The mix is a linear premultiplied mix, kept as one isolated shader function. In this ticket the dab is the brush's tip at its set radius, spacing, flow and a fixed default pickup, on a paint layer with no selection.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [01](01-stroke-renderer-seam.md)

**Status:** done

- [x] The brush editor's Rendering tab has a wet toggle; a brush saved with it on is wet after a reload
- [x] A brush without the wet setting is dry and draws exactly as before; brushes stored before this ticket load unchanged from local and cloud storage
- [x] A wet setting validates with pickup in [0, 1]
- [x] A wet stroke on an empty layer lays the current colour
- [x] A wet stroke dragged from one colour into another carries the first into the second; pixels read back through the engine facade show it
- [x] With flow zero nothing is laid, and the result matches a smudge stroke of the same size and strength
- [x] Only the active layer changes; a locked layer is not changed
- [x] One undo removes the stroke, redo restores it, and a cancelled stroke leaves the layer unchanged
- [x] The stroke survives a reload
- [x] The eraser is unaffected by the brush being wet
- [x] Smudge's existing specs pass unchanged
- [x] A golden image of one wet stroke across a two-colour ground, with a procedural tip, on darwin and linux
- [x] The architecture document gains a decision row for wet mixing and describes the shared direct pass

**Not in this ticket, by decision:** selections, tip sets, dynamics and vector layers (03); the pickup control and hiding of inapplicable controls (04); masks (05); grain (06); the reservoir (07).
