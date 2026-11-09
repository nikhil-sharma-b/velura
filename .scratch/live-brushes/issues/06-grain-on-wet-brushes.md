# 06: Grain on wet brushes

**What to build:** A wet brush with grain shows the paper in the paint it lays, so wet brushes sit on the same surface as dry media. Grain scales the laid colour only, never the paint being dragged: blending over a textured passage must not stamp the grain into it a second time. Scale, depth and movement are read as for a dry brush, and the grain-depth dynamics target reaches a wet dab.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md)

**Status:** done

- [x] A wet brush with grain lays paint bitten by the grain; pixels read back through the engine facade show the texture
- [x] Grain scale, depth and movement behave as they do for the same brush dry
- [x] With flow zero, a brush with grain leaves dragged paint unbitten: the result matches the same brush without grain
- [x] The grain-depth dynamics target changes the bite along a wet stroke
- [x] A browser spec covers it, with a generated grain texture rather than a shipped one

**Not in this ticket, by decision:** grain on the Smudge tool.
