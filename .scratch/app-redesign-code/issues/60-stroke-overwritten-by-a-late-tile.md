# 60: A stroke on a tile still loading is painted over when it arrives

**What to build:** Paint laid while a painting is still loading stays, along with what was stored under it.

**Blocked by:** 58 (tiles read after opening count as a change)

**Status:** ready-for-agent

- [ ] A stroke painted where tiles have not loaded yet is still on the canvas once they are all in, over what was stored there
- [ ] Undoing it leaves what was stored there
- [ ] What is saved and sent holds both

## Notes

Seen while building 58, in the test harness: a painting opened with part of it
out of view, fitted while the rest was held back, then a stroke drawn down over
an unloaded one. Once the tiles were let in, the part of the new stroke on them
was gone. The background loader writes each stored tile over the slot
(`restoreDocument` in `engine/index.ts`), and nothing stops the pen there.

The studio fits the painting on open, so there it needs a canvas opened with
part of the painting out of view, as Restart canvas while zoomed in would be.
That was not tried.
