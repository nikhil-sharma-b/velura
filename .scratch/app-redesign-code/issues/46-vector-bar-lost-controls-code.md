# 46: What the vector bar no longer offers

**What to build:** A place in the redesign for what the old vector tools could do or say and the drawn bar has no control for.

**Blocked by:** app redesign 40 (design), 30 (vector bar and style panel)

**Status:** ready-for-agent

- [ ] Line ends and Corners show a picture of what each choice does over its word, as drawn (8c, 40g): the outline, the path as a thin line, its ends or corner as rings. The pictures take the label's colour when idle, picked and dimmed; with DESIGN.md Segmented control with pictures in Components
- [ ] The style panel has Align to canvas between Corners and the actions: six buttons with tooltips, as drawn (8c, 40g, also 24b, 24i, 24j, 24k), calling `alignVectorObjects` to the canvas
- [ ] The key hint pill under the bar says what the node tool can do with what the pointer is on: a segment (8d), a node with no handles (40i), a handle (Ctrl Click to take it back); and, while a handle is pulled, Ctrl Step by 15°, ⌥ Keep length, and on a cusp ⇧ Mirror (40h)
- [ ] The pill is one component with 45's; it never takes a press
- [ ] The bar's tip counts the selected nodes for nodes of one type too, beside the type's name (40j)
- [ ] Matches the frames, light and dark; DESIGN.md Vector rules 4, 10, 14, 15 and 16

## Notes

Found while building 30, which follows the frames.
