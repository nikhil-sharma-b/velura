# 36: New document dialog

**What to build:** Starting a painting takes one dialog: a name, a size and the paper it is painted on.

**Blocked by:** 35 (document library grid), app redesign 12 and 28 (design)

**Status:** ready-for-agent

- [ ] Dialog 480 wide over the paper veil with Name, Size, Width and Height, and Paper (12i)
- [ ] Today's five presets plus Custom; a preset fills Width and Height, and typing in either selects Custom
- [ ] Help and error share one line; Create is disabled while an error shows ("Width must be at most 8192 pixels.", 12j)
- [ ] Paper (new here): Hot press, Cold press or Rough, shown with real grain; the document opens on the chosen paper
- [ ] Creating locks the fields and reads "Creating…" (12k); a failure says "Could not create that document." beside Try again and keeps what was typed (12l)
- [ ] Hover and keyboard focus on presets, papers, Cancel and Close as 28a–h
