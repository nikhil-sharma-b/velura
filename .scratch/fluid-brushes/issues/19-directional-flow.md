# 19: Directional flow

**What to build:** Gravity and tilt: paint that runs. The artist tilts a document-level **board**, and wet paint moves downhill on it. Below what the paper holds (`FLUID_HOLDS`), a wash slopes: water and pigment gather toward the downhill side and the darker rim forms there. Past it, runs break away from the wet edge and carry a bead of pigment at their tip, leaving a trail. The prototype's momentum term matched the overdamped flow for the effects the milestone needed, so it was not built (PRD: "a momentum term was tried, produced the same pictures at the same cost"). Running paint is where it earns its cost.

**The board.** A steepness (0 is flat, which is off) and a direction on the paper (0–360°, the paper's bottom edge by default). It is stored on the document beside the paper ([15](15-document-level-paper.md)), so it is saved, synced and restored with it, and a change to it is one step that undoes. Off by default: every document and golden baseline painted so far assumes flat paper. Down is measured on the paper, not the screen, so rotating the view does not change which way paint runs. It is not pen tilt either: how the artist holds the pen is not how the paper sits.

**Wet paint reacts to the board at once.** Unlike a paper change, a board change does not settle wet paint first: tilting a board after laying a wash is a real watercolour move. Undo of a board change puts the angle back; paint that ran while it was tilted stays where it ran.

**Runs go on after the pen lifts**, for as long as the paint is wet: the fluid clock already steps every wet body with the pen up (`runFluidClock` in `engine/index.ts`). Running does not push a body's drying deadline back, so a run still moving when its body's deadline passes dries where it is, bead and all, and a steep board cannot keep paint wet forever. With drying paused ([18](18-pause-drying-toggle.md)) a held body is not stepped, so it holds still, runs and all.

**In the step.** A gravity bias goes into the face flow in `stepMain` (`engine/shaders/fluid.ts`): the flow across a face gains `g · (face direction · down)`, everywhere wet. Momentum, the prototype's drag model (`q = old·(1−drag) + q·drag`), applies only where water is past `HOLDS`, kept in the water field's z/w face-flow channels, so no field is added and the pen-down copy undo puts back already holds it. The paper's relief is what breaks a sheet into rivulets. Whether rivulets form this way is the risk, and a spike answers it first. *Changed after the spike (2026-10-16):* they do not ([37](37-spike-do-rivulets-form-past-what-the-paper-holds.md)), and momentum made no picture the bias alone did not, so momentum is not built. Past `HOLDS` a wash slides as a sheet into a dark bead along its downhill edge; drips breaking away from it are [41](41-drips-break-away-from-a-heavy-bead.md). At full steepness, paint past `HOLDS` runs near the one-cell-a-step limit (about 240 document px/s at 120 steps/s); below it, paint only slopes, at any steepness. The curve between is tuned with a pen ([31](31-the-fluid-look-is-tuned-with-a-pen.md)), not set here. With the board flat the gravity and momentum path is skipped, not multiplied by zero, so a flat board paints byte-for-byte what it does today and a wash ends in the same place on every machine (PRD).

**Edges.** A run that reaches the edge of its body's wet tiles claims the next tile downhill, and only that one; when no slot is free, crowding settles a body as a stroke does ([05](05-a-wash-larger-than-the-wet-tile-limit-keeps-painting.md)). Faces are already gated by selection coverage, so running paint pools against a selection edge like masking fluid ([09](09-a-selection-holds-fluid-paint-in.md)). Fluid on a layer mask ([16](16-fluid-brushes-on-layer-masks.md)) runs by the same board. Blotting a run's bead takes water below `HOLDS`, so momentum stops and the run stops ([17](17-blotting-wet-paint.md)); nothing is built for it.

Spec: the fluid brushes PRD in the design docs; design agreed in a grilling session on 2026-10-16. Prototype: branch `fluid-brushes/prototype` (has the drag model, no gravity).

**Split into:**
- [37](37-spike-do-rivulets-form-past-what-the-paper-holds.md): spike: do rivulets form with momentum past `HOLDS`
- [38](38-a-tilted-board-slopes-a-wash.md): the board, and a wash that slopes on it
- [39](39-paint-past-what-the-paper-holds-runs.md): paint past `HOLDS` runs. Blocked by 37 and 38
- [40](40-a-run-carries-its-body-into-the-next-tile-downhill.md): a run carries its body into the next tile downhill. Blocked by 39
- [41](41-drips-break-away-from-a-heavy-bead.md): drips break away from a heavy bead. Follow-up, found by 37

**Blocked by:** none (the fluid brushes milestone, [14](14-architecture-document-catches-up.md), is done)

**Status:** done (37–40 complete; 40 delivered in PR https://github.com/nikhil-sharma-b/velura/pull/116 targeting `dev`, with all CI checks green at `2047e4e`; PR remains open, not merged. 41 is a non-blocking follow-up.)

- [x] Design agreed and this ticket rewritten with acceptance criteria
- [x] 37–40 done (41 is a follow-up and does not keep this open)

**Closure check:** 37 records the spike's verdict; 38 delivers the board, persistence, controls and below-hold sloping; 39 delivers the bias-only running sheet, bead, deadlines, blotting/history behavior and measured cost; 40 carries the body into the next downhill tile with crowding and undo coverage. The cost measurement deferred from 37 and 38 is recorded by 39 and confirmed by 40's final benchmark. Final CI for 40 passed static checks, unit tests, build, all eight browser shards and the required `ci` gate: https://github.com/nikhil-sharma-b/velura/actions/runs/38865406900.

The completed scope follows the implementation clarifications in 38 and 39 rather than this parent's superseded exploratory wording: no momentum or detached rivulets, measured height-drop travel rather than the original near-one-cell-a-step estimate, dry brushes on layer masks (16), and blotting arrests the current front without creating a permanent barrier to upstream rewetting. Detached drips (41) and pen tuning (31) remain separate and do not keep 19 open.
