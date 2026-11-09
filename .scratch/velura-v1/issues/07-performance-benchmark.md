# 07: Performance benchmark

**What to build:** A repeatable benchmark reports frame rate and pen-to-pixel latency for a realistic painting workload on a full-size canvas, so it is known whether the architecture reaches its target before anything is built on top of it.

This is the go/no-go gate on the whole design. If the numbers are far off, stop and revisit the architecture rather than continuing to ticket 08.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] A scripted benchmark drives a realistic stroke workload on a maximum-size canvas
- [ ] It reports sustained frame rate and pen-to-pixel latency against the stated targets
- [ ] Results are recorded in a form that can be compared across runs to catch regressions
- [ ] It is tracked, not a pass/fail CI gate
- [ ] There is no CPU readback anywhere in the interactive path
- [ ] Findings are written up: if targets are missed, the specific bottleneck is identified before further work proceeds
