# 02: Studio shell, finished

**What to build:** The empty-paper studio as a complete screen: edge reveal and pin behaviour, active-tool marker, zoom level and fit-to-screen, brush size cursor, undo/redo, sync state, and Zen mode. Builds on the existing 'Studio — empty paper' frames and the behaviour note.

**Blocked by:** 01

**Status:** done

- [x] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [x] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [x] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [x] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [x] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [x] Edge reveal frames for all four edges, unpinned and pinned
- [x] Active-tool marker that is visible at a glance
- [x] Zoom indicator and fit-to-screen control
- [x] Brush size cursor at small, medium and large sizes, and over light and dark art
- [x] Sync states: saved, saving, offline, failed
- [x] Zen mode (everything hidden) and how to leave it
- [x] Behaviour note updated to match the final frames

## Addendum: brush dot

- [x] Bottom edge has no sliders: pin, current brush, swatches and one brush dot, centred, the same in every studio frame on every page
- [x] Brush dot shows size and opacity; drag sideways to resize, [ and ] still work; tooltip "Brush settings"
- [x] Click opens the brush card (frame 2e): Size, Opacity (Strength for smudge), Smoothing; closes on stroke or Esc
- [x] Foundations Controls has the brush dot and brush card; behaviour note point 12
