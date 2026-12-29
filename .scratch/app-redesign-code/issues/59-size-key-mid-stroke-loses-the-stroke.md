# 59: A size key pressed while drawing loses the stroke

**What to build:** Pressing [ or ] with the pen down keeps the stroke on the canvas.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A stroke with [ or ] pressed partway through lands, with its undo step
- [ ] The same with the eraser and with smudge in hand
- [ ] The new size is the one in hand by the next stroke at the latest

## Notes

Seen while building 57: `]` pressed mid-stroke with the brush left Undo
disabled. `setBrush` cancels the stroke in flight when it applies at once
(`engine/index.ts`). `setEraser` and `setSmudge` cancel in the same way, which
was read in the code and not tried.
