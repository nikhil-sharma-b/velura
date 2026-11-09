# 07: Guides and straight-edge draw beneath the interface

**What to build:** Guides and the stroke-assist straight-edge draw with the canvas, below the interface chrome. They no longer show on top of the tool rail, tool options, layers panel, or view controls, but stay visible over the canvas and the area around it, and stay draggable where they aren't covered.

Found in browser QA of v2 (tickets 16 and 17): a horizontal guide crosses over the tool rail, and a vertical guide and the angled straight-edge cross over the layers panel.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Guides render beneath every floating panel and toolbar
- [ ] The straight-edge and its handles render beneath the chrome
- [ ] Guides and straight-edge remain draggable on the visible canvas
- [ ] Zen mode still shows guides across the full viewport
