# 14: A brush that stays dirty between strokes

**What to build:** The artist can let a wet brush stay dirty: what it picked up in one stroke is still on it for the next, as with a real brush. The reservoir (07) is cleared at pen-up, so every stroke starts clean. Add a "clean brush after each stroke" setting, on by default so behaviour does not change; with it off, the reservoir is kept from one stroke to the next, and a command cleans the brush by hand. Changing brush, colour or tip size has to do something sensible to a dirty reservoir, and undo has to be decided: either undoing a stroke restores the reservoir from before it, or the brush is left as it is and that is stated.

Follow-up to the live brushes milestone, not built in it. This is the first paint state that outlives a stroke, which is a question the fluid brushes milestone also has to answer. Spec: the live brushes PRD in the design docs.

**Blocked by:** [07](07-brush-reservoir.md)

**Status:** done

- [x] A setting chooses whether the brush is cleaned after each stroke; on by default
- [x] With it off, a stroke starts with what the last stroke left on the brush
- [x] A registry command cleans the brush, and the studio shows when the brush is dirty
- [x] Picking a new colour, changing brush, and resizing the tip each have a defined effect on a dirty brush
- [x] What undo does to the brush is decided, built and recorded in the architecture document
- [x] A cancelled stroke leaves the brush as it was before the stroke
- [x] The dirty brush does not survive a reload

## Implementation

Completed on `live-brushes/brush-stays-dirty-between-strokes`. Automatic cleaning is enabled by default and is session-only. Disabling it carries the tip-space load between strokes; `brush.clean` and the studio button discard it. Colour selection, all brush edits (including tip size), and mask/colour domain changes clean it. Stroke undo/redo leave the current load alone; cancellation restores the pre-stroke load. Reload starts clean with automatic cleaning enabled. Architecture D41 and §6.2 record these choices.

Verification: 1,361 unit tests and all 46 wet-brush/grain browser tests pass locally; typecheck, lint and formatting pass. Separate Standards and Spec reviews have no remaining findings. Studio controls were verified in a real browser. Final CI is green on `7642c0a`: production build, static checks, unit tests, all six browser shards (598 passed, one existing skip), and aggregate `ci`. The prior grain fixture now isolates pickup/deposition through pen dynamics instead of editing a brush midstroke, retaining its exact assertions.

PR: https://github.com/nikhil-sharma-b/velura/pull/75 (base `dev`)
CI: https://github.com/nikhil-sharma-b/velura/actions/runs/38100962233
