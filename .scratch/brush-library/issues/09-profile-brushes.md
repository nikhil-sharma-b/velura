# 09: Width-profile vector brushes

**What to build:** The `profile` kind:

- Pressure curve, velocity thinning and minimum width.
- Start/end taper and caps.
- Smoothing amount.
- Seeded tremor (width noise) and wiggle (positional noise along the normal).

All of it produces per-node widths and positions through the existing pressure fit. Presets: Fineliner, Technical pen, Dip pen, Brush pen, Marker, Wiggly, Splotchy. Add an editor section.

**Blocked by:** 08

**Status:** done

- [x] Unit tests: thinning, tremor and wiggle deterministic per seed
- [x] Node edits re-derive the profile
- [x] SVG export writes outline paths
- [x] Golden image per preset family
