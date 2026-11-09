# 10: Command palette, keybinds and settings

**What to build:** The command palette, the keybind editor and the settings panel, including 'Keep tools visible' per edge and preferences sync.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Command palette: empty, typing, results, recent, disabled commands
- [ ] Keybind editor: list, recording, conflict
- [ ] Settings: sections, 'Keep tools visible' toggles, sync state
