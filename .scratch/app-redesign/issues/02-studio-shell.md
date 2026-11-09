# 02: Studio shell, finished

**What to build:** The empty-paper studio as a complete screen: edge reveal and pin behaviour, active-tool marker, zoom level and fit-to-screen, brush size cursor, undo/redo, sync state, and Zen mode. Builds on the existing 'Studio — empty paper' frames and the behaviour note.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Edge reveal frames for all four edges, unpinned and pinned
- [ ] Active-tool marker that is visible at a glance
- [ ] Zoom indicator and fit-to-screen control
- [ ] Brush size cursor at small, medium and large sizes, and over light and dark art
- [ ] Sync states: saved, saving, offline, failed
- [ ] Zen mode (everything hidden) and how to leave it
- [ ] Behaviour note updated to match the final frames
