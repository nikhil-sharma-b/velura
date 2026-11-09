# 10: Calligraphy nib vector brushes

**What to build:** The `calligraphy` kind. Width is `min + (max − min)·|sin(heading − nibAngle)|`, with the nib angle fixed or following tilt direction, blended by fixation. Pressure can scale it, and caps are configurable. Presets: Broad nib, Italic, Pointed tilt nib. Add an editor section.

**Blocked by:** 08 (09 for shared profile params, if built first)

**Status:** done

- [x] Unit tests for the width function and fixation blend
- [x] Tilt-driven nib works with a pen and falls back to fixed with a mouse
- [x] SVG export as outline paths
- [x] Golden image of lettering-like strokes
