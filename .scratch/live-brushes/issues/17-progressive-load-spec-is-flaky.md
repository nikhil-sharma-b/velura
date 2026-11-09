# 17: The progressive load spec is flaky

**What to fix:** `tests/browser/reactive-load-and-sync.spec.ts:199` ("the canvas is usable, and the centre resolves, before every tile has loaded") fails intermittently at its last assertion: `window.sawReadyWhileLoading` is false. The spec expects a subscriber to see a snapshot with `status === "ready"` while `loading` is still true; sometimes the background tail of tiles finishes before the first "ready" publish, so that state is never published.

Seen on PR 65's first CI run (shard 3, failed on the retry too), then passed on the next run with no related change. Locally with `--repeat-each=5` it fails 3 of 5 on `c5c011a`, the commit before the wet brush work, so it predates that work.

**Status:** done (0446afd, which landed after this was filed: the engine starts the background tail only after publishing "ready", so the state is published by construction)

- [x] The spec passes 20 of 20 with `--repeat-each=20` locally (verified on dev at 619c2ca, 2026-10-11)
- [x] The fix makes the ready-while-loading state certain (for example by holding back the tail's tile reads in the harness) and does not weaken the assertion (fixed in the engine rather than the harness; the spec now also delays `popErrorScope` by 1 s, the adverse case, and asserts the same thing)
