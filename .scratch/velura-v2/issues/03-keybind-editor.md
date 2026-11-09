# 03: Preferences panel and keybind editor

**What to build:** A preferences panel gathers app-wide settings and hosts a keybind editor: rebind, unbind, reset one or all, with conflict detection offering swap or reassign. Overrides are a sparse map over defaults, stored locally.

**Blocked by:** 01

**Status:** done

- [x] Preferences panel reachable via command
- [x] Rebind any command by capturing a chord
- [x] Conflict warning names the owning command; swap and reassign both work
- [x] Unbind and reset (single and all) work
- [x] Overrides persist across reloads locally
- [x] Unit tests: override merge, conflict detection, swap
- [x] Studio spec: rebind a key, trigger conflict, verify new binding fires
