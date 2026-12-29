# 63: What is done while the magic wand is still reading applies before its selection

**What to build:** A command or stroke that follows a magic wand click applies to what the click selects, however long the read takes.

**Blocked by:** 62 (the magic wand on a painting still loading)

**Status:** done: branch `app-redesign-code/commands-ahead-of-a-reading-wand`

- [x] A layer cleared straight after a click loses only what the click selects
- [x] A stroke begun straight after a click is clipped to what it selects

## Notes

Found while building 62, on a painting fully loaded. `dispatch` and `penDown` in
`engine/index.ts` do not wait on `wandQueue`, so they run while `selectWand` is
still reading pixels. In the test harness, `selectWand` then `clearLayer`, both
sent without waiting, cleared the whole layer, sampling either way. The stroke
was read in the code, not tried. 62 covers only a click that waits for tiles.

## Decisions

- A reading click holds the queue a tile wait does (60): what is pressed or
  sent meanwhile is done after it, in order. That takes in settings, such as
  the tool and colour. Moving the view does not wait. Nothing shows until the
  click has selected; no frame draws a waiting state.
- A click that cannot be read, or that failed loading drops, takes what waits
  behind it along. Run then, a clear would take the whole layer. So does a
  lost device while a click reads (not tried).
- A click with wet paint dries it itself, so it is waited on from the start.
- A lasso held behind a wait kept only its last 512 points (from 60 and 61,
  and reachable here): fixed.
