# 17: Blotting wet paint

**What to build:** A blot brush that takes water and pigment out of a wash while it is still wet, as a tissue or a thirsty brush does. It works only on the wet surface: tiles still change only when paint settles, so they keep one writer (D42). Lifting dried paint, which needs rewetting, is [35](35-lifting-dried-paint.md).

A brush is blot through `rendering.blot: { water, pigment }`, both zero to one, beside `rendering.fluid` and exclusive with it and with `wet`, as those two already are. `water` is how much standing water and paper dampness a dab takes, both by the same fraction; `pigment` is how much suspended pigment it takes. Deposited pigment is left alone: the step's `LIFT` already moves a little back into suspension while water stands on it, so a long blot lifts some. A blot dab lays nothing. Its strength is the brush's opacity and flow, so their dynamics (pressure and the rest) drive it; blot adds no dynamics target.

The fluid stroke renderer runs the stroke in a blot mode: the pour is replaced by an absorb pass, per cell standing water and dampness × (1 − water · strength · coverage) and suspended pigment × (1 − pigment · strength · coverage), where coverage is the selection's, as the pour's is (ticket 09). The step keeps running while the pen blots, so the wash still moves. A blot dab reaches only cells that already have a wet slot: it never takes a slot, so it never settles a body early. It does nothing on dry tiles, on a layer mask (fluid is off there, ticket 16) and on any layer but the wet one.

Blotting leaves the wet surface's rates and each body's deadline as they were: it is not the brush last put to the surface, and it neither refreshes nor brings forward a deadline. A blotted patch dries with whatever edge the step's existing rule gives where the water fell; there is no rim of its own.

A blot stroke is a wet stroke entry like a fluid stroke's (`keepFields` at pen-down), labelled "blot", lower case as the history's other labels are: undo puts the fields back, redo takes them forward, cancel pushes nothing. A stroke that reached no wet tile pushes nothing either: which cells of a wet tile hold water is on the GPU, and asking would be a readback (D30), so a blot over the dry part of a wet tile is still a step. Over a tile with no wet slot the cursor shows that nothing is wet there, at tile granularity, before the pen goes down.

Two built-in brushes: Tissue (water 1.0, pigment 0.8, a firm round tip or a textured tip if one fits, opacity 100%) and Thirsty brush (water 0.7, pigment 0.25, a soft round tip, pressure on flow). These are starting values; they are tuned with a pen. The brush editor gets a Blot section with the two settings, turned on and off as Fluid is, and turning it on takes fluid and wet off the brush.

Spec: the fluid brushes PRD in the design docs; design agreed in a grilling session on 2026-10-15. Prototype: branch `fluid-brushes/prototype` (no blot in it; the absorb pass is new).

**Blocked by:** none

**Status:** done

- [x] `rendering.blot` is normalised and validated: both settings zero to one, refused beside `fluid` or `wet`, and a brush with no `blot` loads as it was
- [x] A blot stroke over a wet wash lightens it and leaves it wetter nowhere: water and suspended pigment in every cell it reached are at most what they were, and deposited pigment is unchanged by the absorb pass
- [x] With `pigment` at zero a blot takes water only: the wash stops bleeding and blooming where it was blotted, and its colour on settle is the colour it had
- [x] A blot respects the selection: cells the selection leaves out are unchanged, and partly covered cells are taken from by their coverage
- [x] A blot over dry tiles, a layer mask or a layer that is not wet changes no tile, takes no wet slot and pushes no history entry
- [x] A blot stroke never settles a body: with all 64 wet slots taken, blotting settles nothing early
- [x] Rates and deadlines are unchanged by a blot: a wash blotted and one not blotted settle on the same step
- [x] Undo and redo of a blot restore the fields before and after it, and cancel restores them and pushes nothing; the entry is labelled "blot"
- [x] The cursor shows nothing is wet over tiles with no wet slot
- [x] Tissue and Thirsty brush are in the built-in brushes
- [ ] Tissue and Thirsty brush are tuned with a pen — moved to [31](31-the-fluid-look-is-tuned-with-a-pen.md), which is ready-for-human
- [x] The brush editor has a Blot section with water and pigment, and turning it on takes fluid and wet off the brush
- [x] A blot stroke over 64 wet tiles meets D30's frame rate on the display measured, recorded in `docs/design/benchmark.md`
- [-] Pen-to-pixel under 10 ms for a blot stroke — needs a 120 Hz display, which there is none of
- [x] The architecture document's deferred row for rewetting, blotting and lifting says blotting is built and lifting is [35](35-lifting-dried-paint.md)
Brush export and import carrying `blot` is a criterion of [29](29-brush-export-and-import-carry-fluid.md), since no native brush file exists yet.

**Done:** `rendering.blot` is on the brush model (`engine/brush/brush.ts`) and normalised by `convex/lib/brush.ts`. The fluid stroke (`engine/gpu/fluid-stroke.ts`) runs a blot through a pipeline of its own: its dabs multiply into the pigment target what each leaves of a cell, and `blotMain` (`engine/shaders/fluid.ts`) takes water, dampness and suspended pigment out by that, under the selection's coverage. `WetTiles.slotAt` finds a tile's slot without giving it one. The engine's `wetUnder` drives a crossed cursor in `canvas-host.tsx`. Tests: `tests/browser/fluid-blot.spec.ts` and the unit tests on the model, the draft, the presets and the wet tiles. `bun run bench/run.ts --fluid-load` has blot rows, written up in `docs/design/benchmark.md`. The label "blot" is held on the history entry; nothing shows history labels yet, so no test reads it. Tuning the two presets with a pen is on [31](31-the-fluid-look-is-tuned-with-a-pen.md).

**What the tests do not reach:** a selection can't be changed without drying the paint, so the browser test blots inside a selection that covers the whole blot, and partly covered cells are the shader's coverage term alone. The fields are judged by the pixels they glaze to, never read. Blooming stopped by a blot, and a blot on a layer that is not the wet one, are left to the code (`blot()` returns before a dab when its layer is not the wet one). The cursor's hint is tested through `wetUnder`, not rendered. The cursor is asked again when the pointer moves or the layer dries; a body drying while another stays wet leaves the hint stale under a resting pointer, which is [36](36-the-blot-cursor-follows-a-body-drying-under-a-resting-pointer.md).
