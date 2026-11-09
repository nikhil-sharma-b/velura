# 07: Pens that report no pressure

**What to build:** A pen with no force sensor still announces itself as a pen, and the browser fills in a constant pressure for it (0.5 while it is down). The pointer sampler trusts every pen to measure force, so such a pen smudges at half the Strength setting and never reaches it, and a brush with a pressure mapping is pinned partway up its range the same way. The sampler should notice a pen whose pressure never moves and treat it as it treats a mouse: a full press, with no curve applied.

This is the sampler's decision, made once for every tool, which is why it was left out of 02: smudge reads `strokeSensesPressure` as the brush's dynamics do, and both are right as soon as the sampler is.

**Blocked by:** None

**Status:** done

- [x] A pen that reports the same pressure for a whole stroke, at the browser's stand-in value, is read as having no force sensor
- [x] With such a pen a smudge stroke runs at the Strength setting, shown by pixels read back through the engine facade equal to a mouse's along the same path
- [x] With such a pen a brush whose size follows pressure draws at its full size, as it does with a mouse
- [x] A pen that does measure force is unaffected, including one held at a steady pressure that is not the stand-in value
- [x] Decide, and record in the architecture document, how the first samples of a stroke are read before the pen has shown whether its pressure moves
