# 08: Painting, erasing and clearing within the selection

**What to build:** Brush strokes and the eraser are clipped to the selection mask, and Clear empties only the selected area when one exists.

**Blocked by:** 07, 06

**Status:** done

- [x] Stroke pipeline multiplies output by the mask
- [x] Eraser respects the mask
- [x] Clear with selection empties only the selected area, one undo step
- [x] Facade golden images: stroke across selection edge, clear inside selection
