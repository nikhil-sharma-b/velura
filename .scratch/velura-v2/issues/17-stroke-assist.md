# 17: Stroke assist

**What to build:** A positionable, angled straight-edge that constrains brush strokes to a line with full pressure dynamics; a modifier to draw a straight line from the last stroke end; strokes started near a guide snap to it.

**Blocked by:** 15

**Status:** done

- [x] Stroke-assist stage projects samples onto the line before the stabilizer; pressure and tilt preserved
- [x] Straight-edge placed and angled on canvas
- [x] Line-from-last-point modifier
- [x] Strokes near a guide snap to it (once 16 lands; guideless path testable now)
- [x] Unit test of projection; facade golden image of an assisted stroke
