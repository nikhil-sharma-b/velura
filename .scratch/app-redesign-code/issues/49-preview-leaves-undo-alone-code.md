# 49: Looking at a version leaves undo and redo as they were

**What to build:** An artist who undoes a few steps, looks at an earlier version and goes back to now can still redo those steps, and nothing else.

**Blocked by:** 34 (version history panel)

**Status:** ready-for-agent

- [ ] Redo steps there were before a version was looked at are still there after Back to now (today the version is recorded as a step, which drops them)
- [ ] After Back to now, Redo does not put the version back (today it does, without asking and without saving the painting as a version first)
- [ ] Restoring is still one undo step from what it replaced
