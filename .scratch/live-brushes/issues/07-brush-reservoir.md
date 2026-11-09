# 07: Brush reservoir

**What to build:** Until now a wet brush has no memory: each dab drags from the pixel one dab's travel behind it, and the colour it lays is always the picked colour. Give the brush a reservoir: a tip-sized texture that lasts the length of a stroke and holds the paint on the bristles. At pen-down it is filled with the brush colour. Each dab trades paint with the layer per pixel: the layer takes from the reservoir by flow, and the reservoir takes from the layer by pickup. A brush dragged out of red into blue then streaks red into the blue bristle by bristle, and its own colour runs out over a long stroke when pickup is high.

For wet brushes the reservoir replaces the pixel-behind read. Smudge keeps that read and is unchanged. The reservoir is cleared at pen-up, so the brush starts every stroke clean and undo never has to restore brush state. It is the first GPU state that carries paint from dab to dab, which is what the fluid brushes milestone builds on.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [03](03-wet-strokes-follow-selections-tips-and-dynamics.md)

**Status:** done

- [x] A wet stroke that crosses red then blue leaves red in the blue further along the stroke than the same stroke did before this ticket; pixels read back through the engine facade show it
- [x] A long stroke with high pickup over a coloured ground ends up laying the ground's colour, not the brush's
- [x] With pickup zero the reservoir never changes and the stroke covers as before
- [x] With a textured tip, different parts of the tip lay different colours after crossing a boundary at an angle
- [x] Every stroke starts with the current colour, whatever the stroke before it picked up
- [x] The reservoir follows the dab's size, angle and roundness as dynamics change them, without smearing its contents when they do
- [x] Selections, undo, redo and cancel behave as before
- [x] The reservoir is allocated with the renderer, not per stroke, and nothing is read back while the pen is down (D30)
- [x] Smudge's specs pass unchanged
- [x] A golden image of one reservoir stroke across a two-colour ground, with a procedural tip, on darwin and linux; the wet golden from 02 is regenerated deliberately
- [x] The architecture document describes the reservoir

**Not in this ticket, by decision:** a brush that stays dirty between strokes ([14](14-brush-stays-dirty-between-strokes.md)); any reservoir setting in the editor; paint thickness.
