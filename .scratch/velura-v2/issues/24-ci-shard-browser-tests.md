# 24: Shard browser tests and split unit tests in CI

**What to build:** Cut CI wall time (~15 min, of which `bun run test` is ~13m40s) without dropping any check. Split the CI workflow into parallel jobs: a static job (lint, format:check, typecheck), a unit job (`bun run test:unit`), and a build job whose `.next` output is uploaded as an artifact. Browser tests run as a matrix of 4 shards (`playwright test --shard=N/4`) that download the build and serve it with `next start`, each on its own 2-core runner. A final `ci` job `needs` all the others so branch protection requires one stable check name. Each shard uploads `test-results/` on failure under a per-shard name. Keep `workers: 2`, `retries: 1`, the SwiftShader flags and the 15-minute job timeout.

**Blocked by:** 19 (merge current PR first)

**Status:** done

- [x] Static, unit and build jobs run in parallel
- [x] Browser tests sharded 6 ways (4 gave 5m39s), reusing the build artifact (no rebuild per shard)
- [x] Playwright browsers cached on Playwright version
- [x] Aggregate `ci` job fails if any job fails or is cancelled; branch protection points at it (branch protection unavailable on this plan; `ci` is the check to require if enabled)
- [x] Per-shard failure artifacts (`browser-test-results-N`)
- [x] Total test count across shards matches the unsharded run (318 = 6 × 53 via `--list`)
- [x] Wall time measured on a PR before/after (target ≤ 5 min) (~15 min → 4m38s with 6 shards, PR #24)
