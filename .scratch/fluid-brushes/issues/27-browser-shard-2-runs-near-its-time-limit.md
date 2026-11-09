# 27: Browser shard 2 runs near its time limit

**What to build:** On CI the browser tests run in six shards, each with fifteen minutes. Shard 2 took 7m29s on PR #100 and 9m13s on PR #99, and 12m01s on PR #101 ([08](08-water-past-what-the-paper-holds-blooms.md)), where it was cancelled at the limit twice before it passed. The other five take four to seven and a half minutes. Bring shard 2 back to a margin that a slow runner does not use up.

What is known: CI rasterizes WebGPU in software, so a step of the fluid simulation costs by the wet tile, and the fluid specs are most of what is slow. What 08 added to shard 2 is its own spec, `tests/browser/fluid-bloom.spec.ts`: five tests, two of them on a canvas two tiles deep, one of which runs 250 steps twice. What is not known: which tests the shard's twelve minutes go to. The run on PR #101 used the line reporter, which prints no durations.

**Blocked by:** nothing

**Status:** done (PR #102)

- [x] The time each test of shard 2 takes on CI is measured, and the slowest are named here
- [x] Shard 2 finishes in nine minutes or less on CI, by lighter tests, a different split, or more shards, whichever the measurement points to
- [x] No test is dropped or loosened to get there without that being said in the PR
- [x] The settle that did not arrive within fifteen seconds on PR #101's first run (the bloom border tests, four wet tiles and 400 steps) is explained: slow, or never arriving on the software GPU

## What was measured

CI now uses Playwright's list reporter, which prints each test with its time. The first run of PR #102, on the old split of six shards by count:

| shard | test time summed over both workers |
| --- | --- |
| 1 | 781s |
| 2 | 913s |
| 3 | 625s |
| 4 | 439s |
| 5 | 586s |
| 6 | 663s |

Shard 2 by spec: `fluid-brush` 238s, `history` 113s, `fluid-tile-limit` 99s, `fluid-bloom` 95s, `fluid-settle` 83s, `fluid-paper` 80s, `fluid-undo` 74s, `filters` 43s, the other nine 110s together. Its slowest tests on that run:

| seconds | test |
| --- | --- |
| 51.6 | `fluid-tile-limit.spec.ts:222` the paint settled early is what was on screen |
| 46.9 | `fluid-tile-limit.spec.ts:191` a stroke that reaches more tiles than there are slots |
| 36.8, 33.8 | `history.spec.ts:375` a scattered wet / dry stroke reads back the tiles its dabs drew into |
| 34.6 | `fluid-brush.spec.ts:851` a body of wet tiles settles as a whole |
| 31.6 | `fluid-bloom.spec.ts:199` water laid into a drying wash |
| 28.1 | `fluid-brush.spec.ts:812` paint bleeds across a tile border |
| 26.2 | `fluid-bloom.spec.ts:242` a bloom beside a tile border |
| 20.8 | `fluid-paper.spec.ts:208` a dried wash with granulation up |

Two causes. Playwright's `--shard` deals tests by count in file order, and the fluid specs sort together, so one shard had most of them. And the runner matters more than the split: that first run was a fast one. The same tests, beside the same neighbours, took 1.6 to 1.9 times as long on the three runs after it (`fluid-tile-limit:222` 84s to 90s, `fluid-brush:851` 66s to 78s), which is also the ratio between shard 2 on PR #101 (12m01) and on PR #102's first run (8m15) for the same code.

## What was done

- The specs are dealt to eight shards by how long each file takes (`tooling/browser-shards.ts`, weights in `tests/browser/shard-weights.json`, taken from a run on slow runners). Each shard weighs about 577s.
- Eight tests that had run to 44s or more of the 60s CI gives a test are marked `test.slow()`: `fluid-brush` 812 and 851, `fluid-bloom` 191, 199 and 242, `fluid-paper` 208 and 232, `history` 375 (both). On a slow runner they timed out, were retried, and the retries were what took a shard past nine minutes. No assertion changed and no test was dropped.

Browser jobs on the last two runs of PR #102, both green: 3m41 to 6m01, and 3m37 to 6m23.

## The settle on PR #101's first run

Slow, not never. A probe on CI (in the branch for two runs, then removed) painted the same flooded stroke and timed dry now's undo step:

| wet tiles, steps | step arrived after |
| --- | --- |
| four, 400 (PR #101's first run) | 23.4s, 29.7s |
| two, 250 (what 08 shipped) | 7.0s, 9.0s |
| four, none | 0.5s, 0.6s |

`advanceFluid` submits one command buffer a step and returns at once (14ms to 23ms for 400); the settle's step is counted when history's readback of the settled tiles maps, and that waits behind every step still queued. About 15ms to 18ms a wet tile a step on the software GPU, so the fifteen seconds `expect.poll` gave it was short by half.

Found on the way: [28](28-the-thrown-wet-stroke-benchmark-test-counts-no-page-on-a-slow-runner.md).
