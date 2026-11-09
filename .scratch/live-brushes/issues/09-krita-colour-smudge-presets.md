# 09: Krita colour-smudge presets

**What to build:** An artist imports a Krita colour-smudge preset and gets a wet brush. The Krita preset translator reads the paintbrush engine only and reports the smudge option as dropped. Teach it Krita's colour-smudge engine: smudge rate becomes pickup, colour rate becomes flow, and their sensor curves become modulators as existing sensors do. Options with no counterpart (smudge radius, the smearing/dulling mode switch, overlay mode) are dropped and listed in the report the artist sees, as unmappable options already are.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [04](04-pickup-control-and-dynamics.md)

**Status:** done

- [x] A colour-smudge preset translates to a wet brush, with smudge rate as pickup and colour rate as flow
- [x] Sensor curves on smudge rate and colour rate become pickup and flow modulators
- [x] A preset with colour rate off or zero imports as a blender
- [x] Dropped options are named in the report shown after import
- [x] Paintbrush-engine presets translate exactly as before
- [x] Unit tests cover the mapping against a small committed colour-smudge fixture
- [x] A browser spec imports a colour-smudge preset and draws a mixing stroke with it

**Not in this ticket, by decision:** Krita's other engines; adding translated Krita colour-smudge presets to the built-in library.
