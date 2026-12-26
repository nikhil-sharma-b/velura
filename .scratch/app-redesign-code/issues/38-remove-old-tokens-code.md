# 38: Remove the old tokens and controls

**What to build:** The last step: nothing from the old look is left in the code. No visible change.

**Blocked by:** 01–37 and 39 (every other code ticket)

**Status:** ready-for-agent

- [ ] Components use the design token names; the old names kept by 17 are removed
- [ ] Brand, chart, sidebar, tooltip and studio-surface colours that nothing uses are gone, with the old fonts
- [ ] Shared components and app parts nothing imports are deleted, and so are packages only they used
- [ ] No dead commands, preferences or stored keys are left from the rail, top bar or old dialogs; stored settings still in use are migrated
- [ ] Every surface is compared with its frames in light and dark at 1440 × 900, and at 1280 where a frame exists; a difference gets its own ticket
- [ ] DESIGN.md matches what shipped: its "New: the code…" notes are dropped or corrected
- [ ] Type check, lint, format check, unit and browser tests pass
