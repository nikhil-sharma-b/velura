# 46: What the vector bar no longer offers

**What to build:** A place in the redesign for what the old vector tools could do or say and the drawn bar has no control for.

**Blocked by:** app redesign 40 (design), 30 (vector bar and style panel)

**Status:** done: branch `app-redesign-code/vector-bar-lost-controls`

- [x] Line ends and Corners show a picture of what each choice does over its word, as drawn (8c, 40g): the outline, the path as a thin line, its ends or corner as rings. The pictures take the label's colour when idle, picked and dimmed; with DESIGN.md Segmented control with pictures in Components
- [x] The style panel has Align to canvas between Corners and the actions: six buttons with tooltips, as drawn (8c, 40g, also 24b, 24i, 24j, 24k), calling `alignVectorObjects` to the canvas
- [x] The key hint pill under the bar says what the node tool can do with what the pointer is on: a segment (8d), a node with no handles (40i), a handle (Ctrl Click to take it back); and, while a handle is pulled, Ctrl Step by 15°, ⌥ Keep length, and on a cusp ⇧ Mirror (40h)
- [x] The pill is one component with 45's; it never takes a press
- [x] The bar's tip counts the selected nodes for nodes of one type too, beside the type's name (40j)
- [x] Matches the frames, light and dark; DESIGN.md Vector rules 4, 10, 14, 15 and 16

## Notes

Found while building 30, which follows the frames.

- The corner pictures are `JoinPicture` beside the brush sheet's `CapPicture`, which the Line ends use as it is.
- Align to canvas is there only with something selected, as the other actions are. It goes straight into the scene rather than through a transform box, whose bar would close the panel, and shapes already there make no undo step.
- The pill names only keys that change something: ⌥ only for a handle that had a length, ⇧ Mirror only on a cusp with another handle. `vectorHandleHeld` now says which.
- Ctrl is written "Ctrl" on a Mac too, as it is that key. ⇧ and ⌥ read Shift and Alt off a Mac, as in the other pills.
- 40i draws the bare node under the pointer lined in vermilion, so it is.
- With two or more nodes the count takes the Multi-select tip's place, beside "Symmetric" too, where it fits.
- The focus ring goes round the whole of Line ends and Corners, as in 24b; it was on the segment since 30.
- 40j draws Join dim with the two ends picked. 24h and rule 10 light it, so it stays lit.
- The panel scrolls in a window too short for it.
- Found here and left for 65: pulling a handle out of a selected bare node lets the node go.
