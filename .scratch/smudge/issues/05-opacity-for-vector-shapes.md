# 05: Opacity for vector shapes

**What to build:** The artist sets how see-through a vector shape is with one Opacity slider in the shape options. It applies to the next shape drawn and, with objects selected, to those objects. This is how shading is done on a vector layer: lower opacity, a suitable vector brush, and the layer's blend mode, with no separate shade tool.

Vector objects already carry an opacity for their fill and another for their outline; nothing in the studio sets either. The one slider writes both together. They stay separate in the document, so separate controls could be added later without changing saved work.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The shape options show an Opacity slider, using the studio's existing slider controls, for every tool that draws on a vector layer
- [x] A shape drawn after lowering the slider has that opacity on its fill and its outline, whichever of the two it has
- [x] With objects selected, moving the slider changes their opacity and the canvas updates as it moves
- [x] With objects selected, the slider shows their opacity, following the same rule the other shape options use when several are selected
- [x] A drag of the slider is one undo step, and undo restores the earlier opacity
- [x] Strokes from the pen and pressure tools, and objects drawn with vector brushes, take the opacity as shapes do
- [x] The opacity survives a reload and sync
- [x] SVG export carries the opacity, and rasterising the layer gives the same pixels as the vector layer showed
- [x] The setting for new shapes is remembered the way the other shape options are

**Not in this ticket, by decision:** a shade tool for vector layers; separate opacity sliders for fill and outline.
