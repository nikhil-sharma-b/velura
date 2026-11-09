# 02: Command palette

**What to build:** A shortcut opens a palette that fuzzy-searches every registry command, shows each command's current keybind, puts recent commands first, and disables commands whose availability predicate is false.

**Blocked by:** 01

**Status:** done

- [x] Palette opens and closes via a rebindable command
- [x] Fuzzy matching ("clr lay" finds "Clear layer" once it exists; existing commands for now)
- [x] Shows current keybind per command; recent commands listed first
- [x] Unavailable commands are disabled and cannot run
- [x] Studio spec: open palette, type, run a command, verify effect
