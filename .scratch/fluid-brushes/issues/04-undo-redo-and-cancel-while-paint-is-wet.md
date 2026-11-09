# 04: Undo, redo and cancel while paint is wet

**What to build:** At pen-down of a fluid stroke the wet fields of every wet tile are copied on the GPU, and the stroke becomes a history entry holding that copy. Undo while wet restores it and the simulation carries on from there; redo restores the copy taken at the moment of the undo; cancel restores the pen-down copy. Copies are bounded by bytes and dropped oldest first.

A settle, natural or forced, is one history entry over the tiles it wrote, and removes the wet stroke entries from history. Undo with wet paint and no wet stroke entry left settles everything first and then undoes that entry. So undo goes stroke by stroke through what was painted since anything last dried, and passage by passage before that.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [03](03-anything-that-needs-final-pixels-dries-the-layer-first.md)

**Status:** done

- [x] Three fluid strokes then one undo, while wet, leave the wash as it was before the third stroke, and the paint keeps moving
- [x] Redo puts the third stroke back
- [x] A cancelled fluid stroke leaves the wet fields as they were at pen-down
- [x] After a wash settles, one undo removes the whole dried passage and one redo restores it
- [x] When one body settles while another is still wet, the next undo dries the rest and removes that passage; nothing is left half-undone
- [x] The copies stay inside their byte budget over a long wet passage, and undo past the oldest copy behaves as undo with no wet entry
- [x] Nothing is read back from the GPU for a wet stroke entry (D30)
- [x] The architecture document's undo section describes the wet stroke entry and the settle entry

**Not in this ticket, by decision:** restoring wetness when undoing a settle: a passage that has dried stays dry.
