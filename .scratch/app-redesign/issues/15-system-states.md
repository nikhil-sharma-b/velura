# 15: System states

**What to build:** States around the editor itself: unsupported browser, GPU lost and retry, document loading (visible area first), offline and sync failures.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Frames live in `design.figcraft` on a page named for this ticket, at 1440×900 (plus 1280 wide where layout changes)
- [ ] Uses only the foundations from ticket 01 (colours, type, spacing, icons, tooltip, paper fade, motion); anything new is added to the foundations page first
- [ ] Icons are Phosphor Light (or custom drawn to its rules) and every icon-only control shows a tooltip with name and shortcut
- [ ] No layout shift: opening, closing or changing state never moves the canvas or neighbouring controls
- [ ] Every state is drawn: default, hover, focus, active, disabled, empty, loading and error where they apply
- [ ] Unsupported browser page naming what is missing and which browsers work
- [ ] GPU lost with retry
- [ ] Loading states for opening a document
- [ ] Offline and sync-failed states, and recovery
