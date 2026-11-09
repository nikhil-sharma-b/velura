# 18: Pause-drying toggle

**What to build:** A toggle that keeps wet paint wet until the artist dries it, so a wash stays workable: paint laid into it later still bleeds and mixes. The tiles still change only when paint settles, so they keep one writer (D42).

**Hold, not freeze.** While drying is paused, nothing evaporates: the simulation is told an evaporation rate of zero, so a wash keeps its standing water and its suspended pigment. Every body still runs on: the step moves it and its deadline counts down. When the deadline passes, the body **holds** instead of settling: it keeps its wet slots and its fields, water and all, and it is no longer stepped, so a held body costs no GPU time and its flow and bleed are bounded. A paint dab that lands in a held body pushes its deadline back as any dab does, and the body is stepped again until that deadline passes: paint laid into it bleeds, because the water is still there. Pausing affects bodies that are already wet. A held body is drawn from its fields as wet paint is now, and settle lands what is on screen (the glaze rule).

*Changed while building (2026-10-15):* the design first agreed held a body at its deadline with evaporation running. A deadline is set for after the water has gone, so a held body had no water left, new paint laid into it did not bleed, and a blot found nothing to take. Evaporation is off while paused instead, and turning the pause off resumes drying rather than settling (below).

**Scope.** The toggle is session state of an open document. It is off whenever a document is opened, and it is never stored or synced: wet paint is not persisted (D42), and a document reopened dry has nothing to pause. Toggling it is not a history entry; the command goes on `WET_PASSTHROUGH` in `engine/index.ts`, so toggling dries nothing.

**Flushes and other forced settles.** The forced-settle list (fluid brushes 03, architecture §6.2) stays as it is, with one change: while drying is paused, **the idle flush does not dry**. It sends the settled tiles as they are, and paint still wet is not in them. All of these still dry first, paused or not: an explicit save, `beforeunload`, leaving the canvas, a version restore, export, the tab going hidden, every stroke that is not fluid or a blot, and every command not on `WET_PASSTHROUGH`. The tab going hidden still dries because a hidden tab is the one most likely to be killed, and paint that is wet when a tab is killed is lost, as it is today. A window blur does not fire `visibilitychange`, so clicking into another app leaves the paint wet. Pausing makes that loss more likely, since paint stays wet for longer. That cost is accepted.

**The wet tile limit (fluid brushes 05).** The brush still never refuses to paint. When a dab needs a slot and none is free, the body settled early is chosen this way: held bodies first, the one least recently painted into; then, if no body is held, the body due to dry first, as now. The existing rule still applies over both: a body the tile would join, or one a dab of the same frame has landed in, is chosen only when there is no other. A paused session fills all 64 slots sooner, so the rim where a body settled early meets paint still wet ([25](25-a-body-settled-early-leaves-no-rim-inside-the-wash.md)) shows up more often.

**Turning it off.** Drying goes on from where it stopped. Nothing settles as the pause is turned off: every body, held or moving, is given the deadline the deepest water takes at the current rate, since none evaporated while paused, and then dries by itself with the edge darkening evaporation gives. Dry now while drying is paused settles everything, and the pause stays on.

**Blot (fluid brushes 17).** A blot on a held body takes water and pigment out at pour time as it does on any wet body, so the effect shows at once. It does not wake the body: a blot pushes back no deadline, so the blotted cells stay as blotted.

**UI.** A "Pause drying" toggle command in the Brush category of the studio commands, next to Dry now (`features/studio/lib/studio-commands.ts`), with no default shortcut. While it is on, the studio shows a persistent "Drying paused" indicator, so the artist does not take paint that stays wet for a broken brush.

Spec: the fluid brushes PRD in the design docs; design agreed in a grilling session on 2026-10-15. Prototype: branch `fluid-brushes/prototype` (no pause in it).

**Blocked by:** none

**Status:** done

- [x] The engine takes a pause-drying command that sets the toggle on or off, which is on `WET_PASSTHROUGH`, so it dries nothing and pushes no history entry. The snapshot reports whether drying is paused
- [x] A document opens with drying not paused, and the toggle is not written to the document, OPFS or the cloud
- [x] While paused, a body whose deadline passes holds: it keeps its slots, is not settled, pushes no history entry, and is no longer stepped
- [x] While paused nothing evaporates: a held wash keeps its water, so paint laid into it bleeds where unpaused, over the same wash dried, it does not
- [x] The wash a held body shows is the wash it had when its deadline passed: on the test clock, frames taken a number of steps apart while it holds are identical
- [x] A paint dab into a held body pushes its deadline back, and the body moves again until that deadline passes, and then holds again
- [x] Pausing affects bodies already wet: a wash laid before pausing holds instead of settling, if its deadline passes after the pause is turned on
- [x] Turning the pause off settles nothing at once: held bodies move again and dry by themselves, each a history entry when it settles
- [x] Dry now while paused settles every body, and drying stays paused
- [x] While paused, the idle flush sends without drying: wet paint stays wet and is not in what is sent
- [x] While paused, an explicit save, the tab going hidden, leaving the canvas, a version restore and export each still dry everything first, as they do unpaused
- [x] With all 64 slots taken while paused, a dab needing a slot settles the held body least recently painted into, and not a body still moving. With no body held, the choice is as it is now. A body being painted into is still chosen last
- [x] A blot on a held body takes water and pigment from it and does not wake it: the body is not stepped after the blot
- [x] Undo and redo of a wet stroke into a held body put the fields back and forward as they do now. The body holds afterwards if its deadline has passed
- [x] "Pause or resume drying" is a toggle command in the Brush category, with no default shortcut, and the studio shows "Drying paused" while it is on. Labelled as the other toggles are ("Show or hide guides"), not "Pause drying" as first written
- [x] Held bodies cost no step time: a step over 64 held tiles is recorded in `docs/design/benchmark.md` beside the 64-wet-tile step (0.022 ms against 1.568). With every tile held no step runs at all, which is the path nothing wet takes too
- [x] The architecture document describes the pause: D42 or §6.2's Bodies paragraph covers holding; the wet-tile-limit paragraph covers the order held bodies are settled in; the forced-settle list and §9.2 step 2 note that the idle flush does not dry while paused; and the follow-ups row in the deferred table no longer lists the pause as a follow-up
- [x] The fluid brushes PRD's follow-up line for the pause says it is built, as fluid brushes 18: the issues are not in the repository, so it names the ticket as the architecture document does rather than linking it

**Done:** The bookkeeping is in `engine/gpu/wet-tiles.ts`: `due(step, into)` marks the bodies past their deadline without allocating, and `crowding` takes the paused step, putting held bodies before moving ones, the one a dab last reached longest ago first. A ring claims slots without counting as paint. The fluid stroke (`engine/gpu/fluid-stroke.ts`) keeps `paused`, tells the simulation an evaporation of zero while it is (`writeSim`), and `hold()` marks held slots `FLUID_SLOT_HELD` for the step shader (`stepMain` passes them by) and copies each across to the other copy of the fields as it is held, and after a pour or a blot. Turning the pause off, and putting back a copy kept while paused once it is off, give every body the deepest water's time (`outlastDeepest`). The engine has `setDryingPaused` on `WET_PASSTHROUGH`, `dryingPaused` in the snapshot, reset on release and on import, the clock stopped when everything wet is held, and the idle flush told its reason by the flush scheduler. The studio has the palette command and a "Drying paused" word in the title bar. Tests: `tests/browser/fluid-pause-drying.spec.ts`, `tests/browser/pause-drying-command.spec.ts`, a paused case in `tests/browser/fluid-tile-limit.spec.ts`, and unit tests on the wet tiles and the flush scheduler. `bun run bench/run.ts --fluid-load` has held rows.

**What the tests do not reach:** a held wash's two copies of the fields are judged by the pixels they glaze to, and a body's state one step either side of being held differs by less than a pixel shows, so copying a slot across as it is held is tested only through undo, where the copies would otherwise differ by a whole stroke. Leaving the canvas and a version restore while paused are not tested: they dry through the same `dryFluid` as save, export and the tab going hidden, which are. A step over held and moving tiles together, where the shader passes held slots by, is not timed: the benchmark's held rows hold every tile, so no step runs.
