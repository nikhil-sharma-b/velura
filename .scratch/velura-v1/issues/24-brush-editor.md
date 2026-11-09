# 24: Brush editor

**What to build:** The artist opens a brush and shapes it to what the piece needs: the tip and its hardness, the grain and its scale, and — the substance of it — which inputs drive which parameters, each through a curve they draw themselves. A live preview stroke updates as they work, so a brush is dialled in by eye rather than by trial and error.

This is where the dynamics graph from ticket 05 becomes a tool rather than an internal model.

**Blocked by:** 06, 10

**Status:** ready-for-agent

- [ ] A tabbed editor covering shape, grain, rendering and dynamics
- [ ] Tip shape, hardness, roundness, angle and spacing are adjustable
- [ ] Grain texture, scale, depth and movement are adjustable
- [ ] Any input source can be mapped onto any target parameter, and mappings can be added and removed
- [ ] Each mapping's response is shaped with an editable curve, built on the existing pressure-curve component
- [ ] A live preview stroke re-renders as parameters change
- [ ] Quick size and opacity adjustment remains available without opening the editor
- [ ] Edits apply to the working brush without disturbing the saved original until saved
