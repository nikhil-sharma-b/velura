# 03: Vector style popover uses studio controls

**What to build:** The vector shape options popover (fill/outline toggles, fill and stroke colour, cap, join, outline width, and the selected-object actions: transform, duplicate, delete, bring to front, send to back, align) is built from the studio's own controls and matches the rest of the tool options UI. Colour swatches show real colours. When objects are selected, the controls show the selected objects' actual style rather than the tool default, and editing them restyles the selection.

Found in browser QA of v2 (ticket 21): the popover renders unstyled browser buttons, selects and colour inputs; the object actions run together as plain text ("transform duplicate delete front back left hcenter right top vcenter bottom"); the fill colour swatch looks empty although the selected rectangle is filled dark.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Every control in the popover uses studio components with labels and icons consistent with other tool options
- [ ] Fill and stroke swatches show the current colours; "none" fill is shown distinctly
- [ ] With objects selected, controls reflect the selection's style; with nothing selected, the tool default
- [ ] Object actions and the six align anchors are grouped, labelled, and keyboard reachable
- [ ] Studio spec: select an object, change fill colour and outline width from the popover, verify the object changed
