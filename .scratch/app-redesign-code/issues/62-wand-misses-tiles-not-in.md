# 62: The magic wand on a painting still loading selects without the tiles not in yet

**What to build:** A wand click while the painting is still loading selects what it would once it is all in.

**Blocked by:** 61 (layer commands on a painting still loading)

**Status:** done: branch `app-redesign-code/wand-misses-tiles-not-in`

- [x] A click while the sampled tiles are loading selects by all of them
- [x] What is pressed or sent after it applies after it

## Notes

Read in the code while building 61, not tried. `wandPixels` in `engine/index.ts`
reads the GPU surfaces, where a tile still on its way is blank, whichever the
wand samples. `surfacesTaken` there is where a command says whose tiles it
waits for. As 58, 60 and 61, it needs a painting opened with part of it out of
view.

## Decisions

- A click waits for the tiles it reads: the active layer's (or the mask being
  painted), or every layer's when it samples all of them, hidden ones too.
  Those tiles load first.
- It waits behind what already waits, as 60 and 61, and keeps the Shift and Alt
  held as it was made. Nothing shows until it is done; no frame draws a waiting
  state.
- Deselect, invert and copy to a new layer pressed meanwhile are sent, though
  nothing is selected yet (`selectionDue` in the engine's snapshot). In menus
  and the palette they stay disabled until there is a selection.
- Leaving while a click waits makes it, so that a clear behind it takes only
  what it selects. Leaving used to drop any selection first, so a clear of a
  selection still waiting (61) would have taken the whole layer: fixed here.
- Where loading fails, a waiting click is dropped, as a waiting command is.
  Not tried.
