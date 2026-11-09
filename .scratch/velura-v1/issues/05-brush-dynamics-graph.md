# 05: Brush dynamics graph

**What to build:** Strokes respond to how the artist draws. Pressing harder widens the line and deepens the tone; tilting the pen shades the way the side of a pencil does; drawing faster changes the character of the mark. Each response is shaped by a curve rather than being merely linear.

Brushes are still defined in code — the editor UI comes later. This ticket builds the model that makes a real brush library possible at all.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] A brush is serialisable data containing no code or shaders
- [ ] Any input source — pressure, tilt, tilt direction, velocity, direction, randomness, stroke progress — can drive any target parameter
- [ ] Each mapping has its own curve, range, and mix mode
- [ ] Multiple mappings onto one target combine predictably
- [ ] Evaluating the graph is a pure function from brush and stamp context to stamp parameters
- [ ] Evaluation is tested directly with named assertions: a given source value through a given curve yields a specific target value
- [ ] Pressure, tilt and velocity response are verified end-to-end with synthetic pointer sequences carrying known values
