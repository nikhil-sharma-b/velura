# 14: Architecture document catches up

**What to build:** Each ticket updates the architecture document for what it made true. This one covers what is left: the D42 decision row for fluid brushes, the deferred-features table losing fluid brushes and wetness, and a read-through of §6.2, §6.3, §8 and §9.2 against the code as it landed.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [12](12-built-in-fluid-brushes.md), [13](13-fluid-brushes-hold-d30.md)

**Status:** done

- [x] D42 records the decisions and the alternatives turned down: writing tiles directly, persisted wetness, momentum flow, linear RGB mixing in the simulation, full and quarter simulation resolution
- [x] The deferred-features table no longer lists fluid brushes or wetness, and lists what this milestone deferred
- [x] §6.2, §6.3, §8 and §9.2 match the code
- [x] The live brushes PRD's successor line and the fluid brushes PRD's status are current
- [x] The prototype is confirmed absent from the dev branch and present on its own

**Done:** D42 is in the decision record. The deferred-features table drops fluid brushes and paint that stays wet, and lists what the milestone left: oil with body, directional flow (19), rewetting and lifting (17), wet paint kept across sessions, and the other follow-ups (15, 16, 18, 20, 21, 29). "Wetness" in the criterion is paint that stays wet, which shipped; wet paint saved with the document is the PRD's first out-of-scope item and is listed as deferred. §6.2's clock is fluid brushes 13's (the 2 ms budget, fenced timing, steps after the frame is presented) and the wet tile limit is confirmed at 64; §6.2 and §8 name the open tickets their text runs into (22 to 25, 33, 34); the passthrough list names every layer setting it lets through; D29 no longer calls fluid brushes deferred. §6.3 and §9.2 matched the code and are unchanged. The prototype (`tmp/fluid-prototype/index.html`) is on the local branch `fluid-brushes/prototype` at `37e55a8` and not an ancestor of `dev`, which has no `tmp/fluid-prototype/`; the branch is not on `origin`.
