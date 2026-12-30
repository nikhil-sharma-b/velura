# 66: Work done just before leaving the canvas is lost, or not sent

**What to build:** A stroke or command made just before the canvas is left is saved on this device and sent to the account, however soon the artist leaves.

**Blocked by:** 64 (clear behind a reading wand sometimes lost on leaving)

**Status:** done: branch `app-redesign-code/work-done-just-before-leaving`

- [x] A clear, or a stroke just lifted, followed at once by leaving is in the painting when it is opened again
- [x] A clear sent behind a reading magic wand click reaches the account as the canvas is left

## Notes

Found while building 64, in the headless harness (software GPU); not tried on a
real one, where the gap is shorter.

- A clear and `dispose()` in one turn: nothing saved here 3 s later, 3 runs of 3. The same for a pen stroke disposed straight after it was lifted. `dispose` in `engine/index.ts` releases at once when nothing waits, dried or is unsent, while history is still recording the step. The clear also logs `Unhandled rejection: The graphics device is not ready.`
- A clear behind a reading wand is saved here and not sent, 3 runs of 3, with nothing else owed to the account. `dispose` works out `unsent` before the waiting commands have run.
- `leaveAndReopen` in `tests/browser/reactive-load-and-sync.spec.ts` leaves in the same turn as it sends.

## Decisions

- Leaving lands what was lifted or let go (a stroke, a shape or node drag, a
  vector erase, a selection drag) at once, waits for commands under way, and
  only then works out what the account is owed. A stroke still under the pen is
  dropped, as before.
- Commands under way include ones that wait before they record: a clear on wet
  paint, a placed picture. `initialize` and `setBrush` are not waited on.
- The selection is now kept until the engine lets go, so a clear still waiting
  takes only what is selected.
- A document not all loaded, or a version on trial, is still not sent as the
  canvas is left.
- Not tried on a real GPU, and not by closing the tab, which runs no `dispose`.
- A neighbouring fault, older than this, is 67.
