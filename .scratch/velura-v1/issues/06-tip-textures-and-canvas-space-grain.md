# 06: Tip textures and canvas-space grain

**What to build:** Textured brushes read as the media they imitate — a pencil looks like graphite on paper, charcoal looks like charcoal, rather than like tinted blur. The paper grain stays fixed to the canvas as the artist paints over an area, so the surface feels like a sheet of paper rather than texture being dragged along with the cursor.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Brushes can use a greyscale tip texture as their stamp shape
- [ ] Tip textures sample in stamp space, rotating and scaling with the stamp
- [ ] Brushes can apply a grain texture with adjustable scale and depth
- [ ] Grain samples in canvas space and stays fixed as the brush moves over it
- [ ] Painting repeatedly over one area shows a stationary grain pattern, not a moving one
- [ ] Grain depth can be driven by the dynamics graph
- [ ] Golden images cover a textured stroke and an overlapping pass over the same area
