# 31: Command palette

**What to build:** ⌘K finds any command, starts from the ones used last, and says why a command cannot run now instead of hiding it.

**Blocked by:** 18 (shared controls), app redesign 10 (design)

**Status:** ready-for-agent

- [ ] 560 wide, 120 from the top, no scrim; it grows downward only, and the painting stays in view
- [ ] An empty query lists the last five commands run, remembered on this device (10a)
- [ ] Results rank by label, then category; ↑ ↓ move, Enter runs, Esc closes; hovering a row selects it (10b)
- [ ] A command that cannot run stays listed in ink-3 with its reason in place of the category, cannot be selected, and the count says how many are unavailable (10c)
- [ ] Every command that has an availability rule gives a short reason ("Nothing to redo"), and buttons can use the same reason in their tooltips
- [ ] No match says "No commands match …" and where the thing lives (10d)
- [ ] The footer is in 14
