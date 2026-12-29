# 61: Layer commands on a painting still loading miss the tiles not in yet

**What to build:** Clearing, copying, merging, deleting or moving a layer while the painting is still loading takes all of it.

**Blocked by:** 60 (a stroke on a tile still loading)

**Status:** done: branch `app-redesign-code/layer-commands-miss-tiles-not-in`

- [x] A layer cleared while its tiles are loading stays cleared once they are all in
- [x] A layer duplicated or merged while its tiles are loading holds all of them
- [x] A layer moved or transformed while its tiles are loading moves whole
- [x] Undoing each of these, and deleting a layer, brings the whole layer back

## Notes

Read in the code while building 60, not tried. History's index names only the
tiles loaded so far (`pendingTiles` in `engine/index.ts`), and these commands
work from it or from the GPU surface. Only filters wait (`filterReach`), and
the studio gates only undo, redo and export while loading. As 58 and 60, it
needs a painting opened with part of it out of view.

## Decisions

- A command that takes a layer's pixels waits for that layer's tiles, which are
  loaded first: clear, duplicate, delete, remove mask, copy to a new layer,
  move or transform, flip, align, and Restart canvas (all of them). A filter
  waits as it did before.
- What is pressed or sent meanwhile is done after it, in order, as behind a
  waiting stroke (60). Moving the view does not wait. Nothing shows until the
  command is done; no frame draws a waiting state.
- Leaving while a command waits does it and saves it on this device.
- Where loading fails, a waiting command is dropped, since doing it on part of
  a layer would save over what is stored. Not tried.
- There is no command that merges layers, so "merged" is covered by copying to
  a new layer.
- Delete then undo already brought the layer back, but the tiles read after
  the delete were saved and came back as a layer of their own on the next open.
- The magic wand on a painting still loading: 62.
