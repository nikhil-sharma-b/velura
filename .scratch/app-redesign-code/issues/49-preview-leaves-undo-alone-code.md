# 49: Looking at a version leaves undo and redo as they were

**What to build:** An artist who undoes a few steps, looks at an earlier version and goes back to now can still redo those steps, and nothing else.

**Blocked by:** 34 (version history panel)

**Status:** done: branch `app-redesign-code/preview-leaves-undo-alone`

- [x] Redo steps there were before a version was looked at are still there after Back to now (today the version is recorded as a step, which drops them)
- [x] After Back to now, Redo does not put the version back (today it does, without asking and without saving the painting as a version first)
- [x] Restoring is still one undo step from what it replaced

## Notes

- A version on trial is no longer a step: history holds it beside the undo stack (`tryReplacement`, then `discardTrial` or `keepTrial`). The stack is not touched until Restore, so looking costs no redo steps and no old undo steps to the byte budget.
- Restore makes it one step only once it is saved. A save that fails leaves it on trial, with redo still there.
- Also fixed: a version the same as the painting left no step of its own, so Back to now took back the last stroke instead. With nothing drawn in the session, its top bar closed as soon as it opened.
- Wet paint still dries when a version is looked at (D42), and drying is a step. So a wet stroke undone while other paint is still wet cannot be redone afterwards, as after any sync or tab switch. Left as it is: keeping paint wet under a version would have to reach the sync, the restore point saved before a restore and the fluid fields.
- Nothing anyone sees was redrawn, so no frame comparison was made.
