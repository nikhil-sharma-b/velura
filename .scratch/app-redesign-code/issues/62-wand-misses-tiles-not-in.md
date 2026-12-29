# 62: The magic wand on a painting still loading selects without the tiles not in yet

**What to build:** A wand click while the painting is still loading selects what it would once it is all in.

**Blocked by:** 61 (layer commands on a painting still loading)

**Status:** ready-for-agent

- [ ] A click while the sampled tiles are loading selects by all of them
- [ ] What is pressed or sent after it applies after it

## Notes

Read in the code while building 61, not tried. `wandPixels` in `engine/index.ts`
reads the GPU surfaces, where a tile still on its way is blank, whichever the
wand samples. `surfacesTaken` there is where a command says whose tiles it
waits for. As 58, 60 and 61, it needs a painting opened with part of it out of
view.
