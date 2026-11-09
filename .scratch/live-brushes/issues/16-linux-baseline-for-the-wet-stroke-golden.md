# 16: Linux baseline for the wet stroke golden

**What to build:** `tests/browser/wet-brush.spec.ts` compares one wet stroke across a two-colour ground against a golden image. 02 committed the darwin baseline only: linux baselines are made on the CI runner they are compared on, by the "Update Linux snapshots" workflow, which needs the branch pushed. Until `wet-stroke-linux.png` is committed, that spec fails on linux CI for want of a baseline.

**Blocked by:** [02](02-wet-brush-lays-and-drags-paint.md) pushed

**Status:** done (e4a6815; image taken from the failed shard's test-results artifact, since the snapshot workflow is not on the default branch and cannot be dispatched)

- [x] The "Update Linux snapshots" workflow is run on the branch and `tests/browser/wet-brush.spec.ts-snapshots/wet-stroke-linux.png` is committed from its artifact (committed in e4a6815 from the failed shard's artifact instead of the workflow; regenerated in 0951af2)
- [x] The wet brush spec passes on linux CI (all six browser shards green on PR #78)
