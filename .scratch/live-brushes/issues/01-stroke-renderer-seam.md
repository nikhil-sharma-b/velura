# 01: Stroke renderer seam

**What to build:** The renderer holds two stroke paths inline: the buffered stroke every brush uses (stroke buffer, composited onto the layer once, D27) and the direct stroke smudge uses (reads and writes the layer as it goes, D29). The architecture document has said since v1 that the brush engine is already a pluggable stroke renderer; no such thing exists in the code. Pull both paths behind one stroke renderer interface: a stroke begins on a surface, takes dabs, and ends kept or cancelled, returning the region it reached. Nothing the artist can see changes.

This is the prefactor for the milestone: every later ticket lands in the direct stroke, and the fluid brushes milestone adds a third implementation behind the same seam. Spec: the live brushes PRD in the design docs.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The buffered stroke and the direct (smudge) stroke are two implementations of one stroke renderer interface, each in its own module outside the renderer's main file
- [x] The engine facade's public commands are unchanged
- [x] The existing stroke, stroke-buffer, scatter, colour-dynamics, eraser and smudge browser specs pass with their golden images untouched
- [x] The paint and smudge benches show no regression against the recorded results
- [x] Still no allocation in the stroke path beyond the sanctioned smudge page growth, and no pixel read back while the pen is down (D30)
- [x] The architecture document describes the seam and its two implementations, and its deferred-features table no longer claims something that was not there

**Not in this ticket, by decision:** any wet mixing; any change to what a stroke draws; tests against the new interface (it sits where the planned rewrites land, so it is covered through the engine facade).
