# 61: Layer commands on a painting still loading miss the tiles not in yet

**What to build:** Clearing, copying, merging, deleting or moving a layer while the painting is still loading takes all of it.

**Blocked by:** 60 (a stroke on a tile still loading)

**Status:** ready-for-agent

- [ ] A layer cleared while its tiles are loading stays cleared once they are all in
- [ ] A layer duplicated or merged while its tiles are loading holds all of them
- [ ] A layer moved or transformed while its tiles are loading moves whole
- [ ] Undoing each of these, and deleting a layer, brings the whole layer back

## Notes

Read in the code while building 60, not tried. History's index names only the
tiles loaded so far (`pendingTiles` in `engine/index.ts`), and these commands
work from it or from the GPU surface. Only filters wait (`filterReach`), and
the studio gates only undo, redo and export while loading. As 58 and 60, it
needs a painting opened with part of it out of view.
