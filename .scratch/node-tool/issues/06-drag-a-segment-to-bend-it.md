# 06: Drag a segment to bend it

**What to build:** Pressing on a path's outline away from any node and dragging bends that segment, as in Inkscape: the grabbed point follows the pointer and both of the segment's handles adjust so the curve passes through it, weighted by where along the segment it was grabbed. A straight segment becomes a curve on the first drag. Smooth and symmetric end nodes keep their opposite handles in line. A click without dragging selects the segment's two end nodes (Shift adds). Double-click still adds a node. One undo step per drag.

**Blocked by:** 03, 04

**Status:** done

- [x] Grabbed point tracks the pointer within half a screen pixel
- [x] Straight segment turns into a curve
- [x] Smooth / symmetric neighbours stay in line
- [x] Click selects the end nodes
- [x] Unit test for bending a segment through a point; browser spec drags a segment midpoint
