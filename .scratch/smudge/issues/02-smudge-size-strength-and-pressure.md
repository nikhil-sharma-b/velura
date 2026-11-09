# 02: Smudge size, strength and pressure

**What to build:** The artist sets how big the smudge is and how hard it drags, apart from the brush. Smudging usually runs larger than drawing, so the Smudge tool remembers its own size, and changing it leaves the brush's size alone. A Strength slider sets how far paint is carried: low softens an edge, high drags paint a long way. Pen pressure drives strength up to the slider's value, so a light touch softens and a hard press drags. The tip's shape still comes from the brush tool.

**Blocked by:** 01: Smudge smears paint

**Status:** done; a pen that claims a force sensor it does not have was done in [07](07-pens-that-report-no-pressure.md)

- [x] With Smudge active the tool options show Size and Strength, using the studio's existing slider controls
- [x] Changing the smudge size does not change the brush tool's size, and the reverse
- [x] Smudge size and strength are remembered when switching to another tool and back, and across a reload the same way the brush's settings are
- [x] At a higher strength the same stroke carries paint further than at a lower one, shown by pixels read back through the engine facade
- [x] At zero strength a stroke leaves the layer unchanged
- [x] With a pressure-reporting pen, a light stroke carries paint less far than a hard one at the same Strength setting, and full pressure reaches the slider's value and no more
- [x] With a mouse, or a pen that reports no pressure, the stroke runs at the slider's value (the pressureless pen done in [07](07-pens-that-report-no-pressure.md))
- [x] The existing size-change shortcuts change the smudge size while Smudge is active
- [x] The canvas cursor shows the smudge size while Smudge is active
