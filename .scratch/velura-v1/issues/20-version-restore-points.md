# 20: Version restore points

**What to build:** The artist can go back to how a document looked earlier today or earlier in the week, and recover work they painted over in a previous session. Restore points are labelled by time so the right one is findable.

This is deliberately not a synced undo stack — it covers the need that undo cannot, which is history that survives closing the document.

**Blocked by:** 17

**Status:** ready-for-agent

- [ ] A restore point is written at each flush
- [ ] Restore points are retained on a time decay: frequent for the last day, sparser for the last week
- [ ] The artist sees restore points labelled by time and can preview one before restoring
- [ ] Restoring brings the document back to that state without losing the ability to undo the restore
- [ ] Restore points reference stored tiles rather than duplicating them
- [ ] Retention decay is tested with a synthetic history spanning weeks
