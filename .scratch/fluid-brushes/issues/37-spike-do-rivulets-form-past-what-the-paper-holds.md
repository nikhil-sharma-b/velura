# 37: Spike: do rivulets form past what the paper holds

**What to build:** A throwaway answer to the risk in directional flow ([19](19-directional-flow.md)): with a gravity bias in the face flow everywhere wet, and the prototype's drag momentum only where water is past `HOLDS`, does a heavy wash on a steep board break into rivulets that carry a bead at the tip, or does it slide down as one sheet? Built on branch `fluid-brushes/prototype` (`tmp/fluid-prototype/index.html`, which has the drag model and a "Drag (momentum only)" slider), not in the engine. Add a board steepness and direction, the bias term, and momentum gated on `HOLDS`; paper relief stays as it is in the prototype, since it is what should break the sheet.

The answer decides [39](39-paint-past-what-the-paper-holds-runs.md): if rivulets form, 39 builds momentum past `HOLDS`; if they do not at any drag that stays stable, 39 builds runs from the bias term alone, and this ticket says what was seen.

Spec: [19](19-directional-flow.md). Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** none

**Status:** done (branch `fluid-brushes/rivulet-spike`)

**Verdict: rivulets do not form.** No setting tried breaks a straight front. A heavy band on a steep board slides downhill as one slug of even depth (about 64 cells, 128 document px, per 100 steps at `gMax` 0.2), then gathers into one straight dark bead along its whole downhill edge and stops as it thins. Momentum past `HOLDS` changes nothing visible: the momentum and bias-only pictures are the same, as the milestone found for the flat effects. Tried, each on its own and together, at full steepness:

- the bias term alone (`model` 0), and with momentum past spill (`model` 2) at drag 0.15 and 0.05
- downhill creep: the damp front creeps up to 5× faster downhill (`runCreep` 0–4)
- a film's flux, where deeper water runs faster than shallow (`runPow` 3, flux ∝ depth³), so a deeper spot on the front should pull ahead
- rough paper on the flow (`paperK` 0.15 and 0.4, from 0.03) with sideways levelling cut (`kw` 0.05 to 0.01), to seed and keep an uneven front
- a pinned front that gives way only where the bead stands deeper than `runAt` (1.6, 2.2), which is how a real drip starts

Sideways levelling and an isotropic damp front keep the front even faster than any of these make it uneven. A drip needs a place to start that the sim does not make: [41](41-drips-break-away-from-a-heavy-bead.md).

**What the bias term alone does give** is the half [38](38-a-tilted-board-slopes-a-wash.md) needs and most of what [39](39-paint-past-what-the-paper-holds-runs.md) can have: below the paper's hold a wash gathers pigment and its dark rim on the downhill side and stays in its damp area (`spike-37/slope-steep.png` beside `slope-flat.png`); past it, the wash slides as a sheet and dries with a dark bead along its downhill edge (`runs-bias-only.png`, `runs-pinned-bead.png`). Bias as built: across a face, `gravity · (face direction · down) · donor water`, the donor being the cell upstream, inside the same ±⅕-of-the-donor limit as the flow.

**Seen along the way:** on the slope test the downhill rim shows one-cell-wide dark teeth, the cell grid showing through a front, as in [30](30-the-bloom-front-follows-the-cell-grid.md). A wash whose pigment has been swept down dries lighter than the bare paper on the prototype's display; not looked into, and the engine composites differently.

- [x] The prototype has a board steepness and direction, a gravity bias in the face flow, and momentum only past `HOLDS`; with the board flat it paints what it does now (the same stroke on this branch and on `fluid-brushes/prototype` gives a byte-identical canvas, `spike-37/flat-board.png`)
- [x] A heavy wash on a steep board either breaks into rivulets with a bead at the tip or does not; this ticket records which, with screenshots, at what steepness and drag, and whether the step stays stable. Not with a pen: run from the prototype's scripted `proto` API in headless Chromium, so every case is the same stroke. Stable: no negative water, no oscillation; with evaporation off and `wMax` raised so nothing is clamped, total water moved 0.04% over 400 steps with the bias alone and 0.4% with momentum, which is rgba16f rounding. At the prototype's `wMax` 1 a bead piling past it is clipped, and momentum piles it higher, so it loses more water there
- [x] Below `HOLDS`, at full steepness, a wash slopes and pools toward the downhill edge and does not run
- [ ] The step's added cost over the prototype's overdamped step is noted. Not measured: the only WebGPU here headless is SwiftShader, which says nothing of a GPU's cost. Momentum is not being built, so only the bias's cost is left, a multiply and a select per face, and [39](39-paint-past-what-the-paper-holds-runs.md)'s benchmark row times it in the engine
- [x] This ticket's verdict is written into 39 (the bias term alone), with the gravity values to start tuning from
