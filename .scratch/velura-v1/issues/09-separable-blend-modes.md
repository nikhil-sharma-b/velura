# 09: Separable blend modes

**What to build:** The artist can set a layer's blend mode to build shading, glows and colour effects non-destructively, using the separable modes: Normal, Multiply, Screen, Overlay, Darken, Lighten, Colour Dodge, Colour Burn, Hard Light, Soft Light, Difference, Exclusion, Add and Subtract.

The four non-separable modes come later, as they need full luminosity maths.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Each blend mode is a generated pipeline rather than a branch in a shared shader
- [ ] Pipelines are created lazily for modes actually in use
- [ ] Blending happens in linear light, so gradients and glazes show no dark fringing
- [ ] Modes compose correctly with layer opacity
- [ ] A golden image per mode over a fixed pair of layers
- [ ] Adding a mode requires no change to the compositor
