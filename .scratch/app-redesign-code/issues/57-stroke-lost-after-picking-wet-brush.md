# 57: A stroke made right after picking a wet brush is sometimes lost

**What to build:** A stroke drawn as soon as the library closes is painted and can be undone.

**Blocked by:** none

**Status:** done: branch `app-redesign-code/stroke-lost-after-picking-wet-brush`

- [x] A stroke made right after picking any of the four wet brushes from the library lands, with its undo step, every time
- [x] `tests/browser/built-in-wet-brushes.spec.ts` ("… paints with its shipped tip") passes 100 runs in a row

## Notes

Seen while building 53, and present on `studio/app-redesign` without it: 4 of 90 runs failed (`--repeat-each=30`), Dry brush and Oil flat among them. Undo stays disabled for 5 s, and in the one trace looked at the canvas is still blank, so the stroke is gone rather than late. The cause was not studied; the tip and grain are still being fetched at that moment.

## Cause

A brush whose tip or grain is still being fetched applies when it arrives, and
applying a brush cancels the stroke in flight. A stroke begun in between was
drawn with the brush still in the hand, then wiped. Oil round fetches nothing,
but queues behind an earlier pick that does.

## Decisions

- A stroke begun before the picked brush has arrived is made with the brush
  still in the hand, which is the one the bottom bar shows. The picked one is
  taken up when that stroke has landed. The stroke is not held back for the new
  tip, which would leave the pen drawing nothing while it loads.
- A brush change that had to wait cancels nothing, so a shape or selection drag
  begun meanwhile is kept too. One that applies at once behaves as before.
- The Blender over bare canvas still lays nothing and makes no undo step, as it
  is meant to.
- The 100 runs: each of the three "paints with its shipped tip" tests was run
  100 times. One run on a cold dev server failed before the page had mounted;
  every run after it passed.
