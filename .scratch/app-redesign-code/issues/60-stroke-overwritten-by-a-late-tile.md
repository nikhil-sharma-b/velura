# 60: A stroke on a tile still loading is painted over when it arrives

**What to build:** Paint laid while a painting is still loading stays, along with what was stored under it.

**Blocked by:** 58 (tiles read after opening count as a change)

**Status:** done: branch `app-redesign-code/stroke-overwritten-by-a-late-tile`

- [x] A stroke painted where tiles have not loaded yet is still on the canvas once they are all in, over what was stored there
- [x] Undoing it leaves what was stored there
- [x] What is saved and sent holds both

## Notes

Seen while building 58, in the test harness: a painting opened with part of it
out of view, fitted while the rest was held back, then a stroke drawn down over
an unloaded one. Once the tiles were let in, the part of the new stroke on them
was gone. The background loader writes each stored tile over the slot
(`restoreDocument` in `engine/index.ts`), and nothing stops the pen there.

The studio fits the painting on open, so there it needs a canvas opened with
part of the painting out of view, as Restart canvas while zoomed in would be.
That was not tried.

## Decisions

- A brush or eraser stroke is drawn as the pen moves, and lands in its layer
  once the tiles under it are in. One on tiles already in lands at once, as
  before.
- A smudge, wet, fluid or blot brush reads the paint under it as it goes, so
  its press is held until the layer is in (every layer, when it samples all of
  them), then made as it was drawn. Nothing shows until then.
- Presses and commands made while a stroke waits are done after it, in order.
  Moving the view does not wait.
- The layer the pen is on is loaded first.
- Leaving while a stroke waits lands and saves it on this device; the next open
  sends it.
- Where loading fails, a waiting stroke is dropped, since landing it would save
  it over what is stored.
- Layer commands on a painting still loading: 61.
