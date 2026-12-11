# 12: Vector tool states code changes from the design

**What to build:** The code changes app redesign 24's design needs.

**Blocked by:** app redesign 24 (design), and the 08 vector bar in code (one fixed bar for tools, Fill, Outline, Width and node controls, with the style panel under the chips): where that isn't built yet, build these states with it

**Status:** ready-for-agent

- [ ] The vector bar is Tab stops for the tools (one stop, ← → move, Enter or Space picks), then Fill, Outline, Width and each tool option; the foundations ring (2 px vermilion, 2 px gap) shows on keyboard focus; tooltips show on focus as on hover
- [ ] The style panel tabs through the Fill colour and switch, the Outline colour and switch, Opacity, Line ends (one stop), Corners (one stop), then each action; ← → pick within Line ends and Corners
- [ ] Ellipse while drawing shows the size pill by the cursor, as the rectangle (today no readout)
- [ ] Line while drawing: a 6 px paper square at the start and a pill with length and angle ("399 px · 24°"); the bar tip reads "⌥ no snapping"
- [ ] Polygon while drawing: corners as 6 px paper squares, the last ink; the placed sides drawn; a 2/4 ink dash at 60% to the pointer; the fill of the shape ↵ would close (today the preview counts the pointer as a corner); a Sides readout in the bar after Width and the tip "↵ closes", in place of today's hint line
- [ ] Node type field in the bar opens a menu (Cusp ⇧C, Smooth ⇧S, Symmetric ⇧Y, Auto ⇧A; current Medium on ink 4%, hover ink 6%; ↑ ↓ Enter pick, Esc closes) that sets every selected node (today only keys and Ctrl-click change type)
- [ ] With several nodes selected the field reads "Mixed" in ink-2 when their types differ; the tip shortens today's "N of M nodes selected" to "N of M nodes"
- [ ] Join in the bar is enabled exactly when the engine allows it (two open ends, or one or two whole open paths) with the tooltip "Join curves ⇧J", and dims at 35% otherwise; Join with a segment stays in the style panel and on ⌥J
- [ ] A fill or outline that is off keeps its swatch, with the kept colour at 35%, in the panel and on the bar chip (today a slash and "None"); with the outline off, Line ends and Corners stay disabled (as today) and the bar's Width is disabled too, all at 35%
- [ ] With several objects selected, values that differ show as Mixed: a swatch with a dash (paper-raised, ink 24% ring, 8 px ink-2 dash), "Mixed" in ink-2 for Opacity and Width, the opacity slider with no thumb, Line ends or Corners with nothing picked; a change sets every selected object (today the bottom object's style stands for all; `engine/doc/vector-objects.ts` needs a per-field "mixed" read)
- [ ] An empty vector layer: the bar's tip reads "Empty layer · U draws" until the layer has an object
