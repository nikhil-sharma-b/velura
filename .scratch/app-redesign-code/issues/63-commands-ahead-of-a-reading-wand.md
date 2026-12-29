# 63: What is done while the magic wand is still reading applies before its selection

**What to build:** A command or stroke that follows a magic wand click applies to what the click selects, however long the read takes.

**Blocked by:** 62 (the magic wand on a painting still loading)

**Status:** ready-for-agent

- [ ] A layer cleared straight after a click loses only what the click selects
- [ ] A stroke begun straight after a click is clipped to what it selects

## Notes

Found while building 62, on a painting fully loaded. `dispatch` and `penDown` in
`engine/index.ts` do not wait on `wandQueue`, so they run while `selectWand` is
still reading pixels. In the test harness, `selectWand` then `clearLayer`, both
sent without waiting, cleared the whole layer, sampling either way. The stroke
was read in the code, not tried. 62 covers only a click that waits for tiles.
