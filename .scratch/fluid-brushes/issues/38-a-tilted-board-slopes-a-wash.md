# 38: A tilted board slopes a wash

**What to build:** The document-level board from directional flow ([19](19-directional-flow.md)), and the gentle half of what it does: below what the paper holds, wet paint drifts downhill, and a wash gathers toward its downhill side, where the darker rim forms. No runs yet ([39](39-paint-past-what-the-paper-holds-runs.md)).

The board is an optional `board` (steepness 0..1 and direction in degrees on the paper, 0 being the paper's bottom edge) in `DocumentStructure`, beside `paper`, written only when not flat, so it needs no Convex schema change and travels with every flush, device and version, as paper does ([15](15-document-level-paper.md)). A missing or malformed board reads as flat. A change to it is one step that undoes. It does not settle wet paint first: wet bodies react to the new board on the next step. Undo puts the angle back and leaves paint that has moved where it moved.

In `stepMain` (`engine/shaders/fluid.ts`) the face flow gains a gravity bias, `g · (face direction · down)`, with `down` the board's direction turned into document space and `g` from the steepness, passed as one uniform with the other sim rates. Down is on the paper: rotating the view does not change it. The bias is bounded as the flow is now (`FACE_SHARE` of the donor), so no water is made or lost. With the board flat the bias is skipped, not multiplied by zero.

A document-level board control in the studio, beside the paper picker: steepness and a direction dial.

*Changed while building (2026-10-16):* the bias is a drop in the paper's height, `STEEPEST_FALL` (0.05) times the steepness per cell downhill, added to the height difference water levels by, as the paper's relief is. The spike's form (37), a pull in proportion to the water upstream, moves every cell downhill at one speed with nothing holding water back: a light wash slid whole into its bottom edge, past `HOLDS` and past `FLUID_MAX_WATER`, where the excess was clipped and 6.5% of the water lost in 200 steps. Levelled to a tilted surface, a wash slopes and keeps its water. And a fluid brush on a layer mask is a dry brush (16, wontfix), so nothing on a mask is wet to run: the criterion is that a board changes nothing there. A test-only readback, `readWetWater`, sums the wet water for the conservation check, sanctioned beside `readSelection` in the no-readback test.

Spec: [19](19-directional-flow.md); the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** none

**Status:** done (branch `fluid-brushes/tilted-board`)

- [x] With the board flat, a fluid stroke paints byte-for-byte what it does today; the existing fluid golden baselines pass unchanged
- [x] The board is saved in `DocumentStructure` only when not flat; a tree saved before this ticket and one on a flat board compare the same. A missing or malformed board loads as flat
- [x] Flush and reload show the chosen board; restoring a version restores its board (the board is part of the tree every one of those paths restores; save and reload is tested, the others ride the same tree)
- [x] A wash below `HOLDS` on a tilted board dries with more pigment and a darker rim on its downhill side than the same wash flat, and its water stays within the wash's wet tiles
- [x] The same wash with the direction dial turned 90° gathers to the side the dial points to; rotating the view does not change where it gathers
- [x] Total water in a wash on a tilted board, with evaporation off, is the same after any number of steps (within float tolerance)
- [x] Changing the board with wet paint present settles nothing and pushes one history entry; the wet paint moves the new way on the next steps. Undo puts the angle back and leaves the paint as it is
- [x] With drying paused, a held body on a tilted board does not move
- [x] Running paint pools against a selection edge: on a tilted board, no pigment crosses the selection's downhill edge
- [x] A fluid stroke on a layer mask stays a dry brush on a tilted board (16): the same pixels as on a flat one
- [x] On the test clock, the same strokes on the same board end in the same pixels across runs
- [x] The studio has a board control beside the paper picker: steepness and a direction dial
- [x] The architecture document and the fluid brushes PRD describe the board; the PRD's out-of-scope line for directional flow points to 19

**Done:** `engine/doc/board.ts` holds the board, `normaliseBoard` and `boardDown`; the document and its structure carry it beside the paper. The engine has `setBoard` on `WET_PASSTHROUGH`, `board` in the snapshot, and `syncComposition` hands it to the renderer however the document came to it. The fluid stroke writes it into the simulation's uniform as `fall` (the uniform's slot rows move from byte 32 to 48), and `faceFlow` in `stepMain` adds the drop to the height difference only when the board is not flat. The studio has `BoardControl` beside the paper picker: a steepness slider and a dial for down, each one step as it is let go. Tests: `tests/browser/fluid-board.spec.ts` (13), `tests/browser/board-control.spec.ts`, `tests/unit/board.test.ts`, and the board in `tests/unit/structure.test.ts`. Every fluid spec and the fluid golden baselines pass unchanged. Measured on a 48 px wash dried at full steepness: 2.1 times the paint below the stroke as above it, 1.4 at half, 1.0 flat.

**What the tests do not reach:** a version restore and another device opening the document, which ride the same tree as save and reload. The step's cost with the board tilted is not timed here: the drop is one multiply-add a face, and [39](39-paint-past-what-the-paper-holds-runs.md)'s benchmark row times the tilted step.
