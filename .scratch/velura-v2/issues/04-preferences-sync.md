# 04: Preferences sync

**What to build:** Preferences and keybind overrides sync per user via a new Convex preferences table, cached locally so shortcuts work before sync. Anonymous users' local preferences migrate into the account on upgrade.

**Blocked by:** 03

**Status:** done

- [x] Convex preferences table with per-user record
- [x] Overrides made on one session appear in another signed-in session
- [x] Local cache used before sync resolves
- [x] Anonymous-upgrade migration carries preferences
- [x] Convex function tests for read/write and ownership
