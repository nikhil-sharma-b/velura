# 23: A small blender leaves a comb

**What to build:** A blender drags from the pixel one dab's travel behind it, as smudge does, and is held to the wet spacing floor of four pixels (10). 19 found what that does to a small dab: its neighbours are too far apart to cover the path evenly, so pixels are handed on an uneven number of times and the smear is a comb. Measured on a blender with pickup 0.9 dragged out of a bar of paint, the largest step back up along the smear is 0.48 of full coverage at a radius of 2 px (a dotted line), 0.29 at 4 px, 0.14 at 8 px, and all but gone by 12 px (0.02). Smudge at the same sizes, a quarter of a radius apart, has none.

Decide what a small blender does: follows smudge's spacing below the radius where the floor combs (22 is done: a blender's dabs, like smudge's, now share a compute pass a frame's worth at a time, so close spacing no longer costs the frame; measure it), or evens out what each pixel is handed at wide spacing in the dab itself. Wet brushes with a reservoir do not drag from the dab behind and were not seen to comb; check that they do not.

A browser spec for smudge holds its smear to thinning only (`smudge.spec.ts`); a blender wants the same.

**Blocked by:** [19](19-smudge-spacing-floor.md)

**Status:** done

- [x] A blender's smear only thins along the stroke, at any radius it can be set to
- [x] A wet brush with flow is checked for the same
- [x] What it costs the frame is in the benchmark document

**Completed:** Blenders cap their pitch at smudge spacing, including presets that request wider spacing. Pixel regressions cover radii 0.5 through 32 px. Reservoir brushes were checked with pickup 0.9 and flow 0.3: their smear can ripple even at smudge spacing, so the original assumption is corrected in the benchmark document and their spacing is retained. `--blender` reproduces the measured frame cost; the measurements here are on `af3c4da`, before ticket 22's compute-dab change reaches dev.
