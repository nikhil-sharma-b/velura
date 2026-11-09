# 14: Eraser and eyedropper

**What to build:** The artist erases with the same expressiveness as painting — the eraser uses the same brush shapes, textures and dynamics, so removing paint is as controlled as applying it. The eyedropper samples a colour from the canvas so colours already in the piece can be reused.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] The eraser removes paint from the active layer, respecting locks
- [ ] The eraser uses the full brush model: shape, texture, pressure and dynamics
- [ ] Erasing goes through the stroke buffer, so one erase stroke is one undo step
- [ ] Erasing is correct on layers with transparency, leaving no dark or light fringe
- [ ] The eyedropper samples the composited colour under the cursor
- [ ] The eyedropper can be invoked by a modifier key without leaving the brush tool
