# 64: A clear sent behind a reading wand click is sometimes missing after leaving

**What to build:** A clear sent behind a magic wand click that is still reading is in the saved painting every time the artist leaves, or the test that says it is not is put right.

**Blocked by:** 63 (what is done while the magic wand is still reading)

**Status:** done: branch `app-redesign-code/clear-behind-a-reading-wand-sometimes-lost-on-leaving`

- [x] Whether the clear is lost, or the test reopens before it is saved, is known
- [x] `leaving while a click is still reading keeps a clear sent behind it to what it selects` in `tests/browser/reactive-load-and-sync.spec.ts` passes 200 times in a row

## Notes

Found while running the full suite for 42, which changes nothing this test loads. The reopened painting had all three lines still in it (`["black","black","black"]` for `["paper","paper","black"]`), so nothing was cleared. Run alone with `--repeat-each=24`, it failed 6 times of 96 on the base branch at a3f350c, and more often in some runs than others.

One thing to check, read in the test and not tried: it waits for any save later than the document's `updatedAt`, which a save made before the clear might satisfy.

## Decisions

- The clear is not lost: the test reopened too soon. Leaving here saves twice, the selection (tiles unchanged, already newer than the account) and then the clear, about 70–230 ms later in the harness.
- The test now waits for the stored tiles to change, through `leaveAndReopen`, and still sends and leaves in one turn. It fails when the engine is made to drop the waiting clear. 200 of 200 passed.
- `leaveAndReopen` no longer takes a manifest read while being written, which reads as no tiles, for a change.
- The engine is unchanged. Two faults found beside this one are 66.
