# 04: Pickup control and dynamics

**What to build:** The artist sets how much a wet brush mixes, and can drive it from the pen. The brush editor shows a pickup control while wet is on, and pickup becomes a dynamics target, mapped to pressure, tilt or speed through the same curve editor as every other target. With wet on, the controls that cannot apply to a stroke written straight to the layer (stroke opacity, accumulation, blend mode) are hidden; their values stay on the brush, so turning wet off restores them. Flow is labelled so it reads as the amount of colour laid.

Spec: the live brushes PRD in the design docs.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md)

**Status:** done

- [x] With wet on, the Rendering tab shows a pickup control from 0 to 1
- [x] With pickup zero a wet stroke covers and drags nothing; with pickup high and flow low it mostly blends
- [x] With wet on, stroke opacity, accumulation and blend mode are hidden, and they return with their earlier values when wet is turned off
- [x] Pickup is a dynamics target, evaluated per dab and clamped to [0, 1], listed in the editor only while wet is on
- [x] Pressure mapped to pickup changes how much a stroke drags along its length; pixels read back through the engine facade show it
- [x] A device with no force sensor runs pickup at its setting
- [x] The editor's preview stroke draws wet when the brush is wet
- [x] A browser spec covers the controls hiding and showing and a saved wet brush keeping its pickup

**Not in this ticket, by decision:** a clean-brush toggle ([14](14-brush-stays-dirty-between-strokes.md)); any control for the reservoir.
