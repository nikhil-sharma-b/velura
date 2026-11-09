# 18: Flow zero is a different brush, and the editor does not say so

**What to build:** A wet brush whose own flow is zero is a blender: it has no reservoir and drags from the pixel one dab behind, as Smudge does (decided in 08, where the built-in Blender would otherwise have done nothing). A brush at any flow above zero trades paint with its reservoir. So the flow slider has a cliff at its zero end: at 0 the brush drags visibly, at 1% it lays almost nothing and drags almost nothing. Make that legible in the editor, or remove the cliff.

Options to weigh: name the state in the Rendering tab when a wet brush's flow is zero ("Blender: lays nothing, drags what is there"); or give wet brushes an explicit blender switch in the brush model and stop reading it off flow; or have the reservoir path blend continuously into the pixel-behind read as flow falls.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [08](08-built-in-wet-brushes.md)

**Status:** done ([PR #79](https://github.com/nikhil-sharma-b/velura/pull/79), merged into dev). Took the first option: the Rendering tab names the state; the brush model and the engine are unchanged, so the cliff itself stays

- [x] An artist taking a wet brush's flow to zero in the editor is told what the brush now does (note under Flow and the Wet switch's subtitle; `tests/browser/brush-editor.spec.ts`, "a wet brush taken to no flow is named as the blender it has become")
- [x] The built-in Blender still drags paint and lays none (unchanged; `tests/browser/built-in-wet-brushes.spec.ts` "the blender lays no colour on an empty layer" and "the blender drags paint out of what it crosses")
