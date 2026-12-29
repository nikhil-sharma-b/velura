# 59: A size key pressed while drawing loses the stroke

**What to build:** Pressing [ or ] with the pen down keeps the stroke on the canvas.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/size-key-mid-stroke-loses-the-stroke`

- [x] A stroke with [ or ] pressed partway through lands, with its undo step
- [x] The same with the eraser and with smudge in hand
- [x] The new size is the one in hand by the next stroke at the latest

## Notes

Seen while building 57: `]` pressed mid-stroke with the brush left Undo
disabled. `setBrush` cancels the stroke in flight when it applies at once
(`engine/index.ts`). `setEraser` and `setSmudge` cancel in the same way, which
was read in the code and not tried.

## Decisions

- The stroke takes the new size from its next dab, as the ring under the pen
  does. It is not held back until the pen lifts.
- This goes for any command that changes a size and nothing else, so dragging a
  size slider with a second hand keeps the stroke too. Anything else about the
  brush, eraser or smudge changed mid-stroke still cancels it, as before.
- A wet brush is not cleaned under a stroke that goes on: its load stays.
- An eraser mark on a vector layer keeps the width it began with, and the next
  one is the new size. A mark there has one width.
- A selection being dragged out is no longer dropped by a size key either.
- Each stroke now makes its own resampler at pen-down, from the size in hand.
