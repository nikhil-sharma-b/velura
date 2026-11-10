# 08: Vector tools

**What to build:** Vector layers: shapes, Bézier paths, pressure strokes, the shape style panel and the node tool.

**Blocked by:** 02

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply (focus, ellipse/line/polygon in progress, node type list open, fill off, multi-select moved to 24)
- [x] Shape and path tools with in-progress states
- [x] Shape style panel: fill, stroke, width
- [x] Node tool: select, move, convert, delete points

**Design decisions that change behaviour (carry into DESIGN.md, ticket 18):**

- Vector tools share the fixed-width top-centre bar; the style panel opens from the bar's Fill and Outline chips instead of a side panel.
- Outline width sits in the bar (the code sets it with the size control on the rail).
- Node type is a list in the bar (Cusp, Smooth, Symmetric, Auto); Join dims until two ends are selected.

- Bars end in a quiet tip (12px, muted, right-aligned) that fills the free space: modifier keys for the current tool. Kept to a few words so it never cuts off; left out when the bar is full (magic wand, vector brush, node tool). A divider sets the tip apart from the controls.
