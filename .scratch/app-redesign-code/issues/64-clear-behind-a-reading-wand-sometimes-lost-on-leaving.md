# 64: A clear sent behind a reading wand click is sometimes missing after leaving

**What to build:** A clear sent behind a magic wand click that is still reading is in the saved painting every time the artist leaves, or the test that says it is not is put right.

**Blocked by:** 63 (what is done while the magic wand is still reading)

**Status:** ready-for-agent

- [ ] Whether the clear is lost, or the test reopens before it is saved, is known
- [ ] `leaving while a click is still reading keeps a clear sent behind it to what it selects` in `tests/browser/reactive-load-and-sync.spec.ts` passes 200 times in a row

## Notes

Found while running the full suite for 42, which changes nothing this test loads. The reopened painting had all three lines still in it (`["black","black","black"]` for `["paper","paper","black"]`), so nothing was cleared. Run alone with `--repeat-each=24`, it failed 6 times of 96 on the base branch at a3f350c, and more often in some runs than others.

One thing to check, read in the test and not tried: it waits for any save later than the document's `updatedAt`, which a save made before the clear might satisfy.
