# 12: Generalised transform (prefactor)

**What to build:** Extract the placed-image transform into a shared affine transform session — preview from the untouched source, single resample on commit, cancel discards — so layers, selections and vector objects can use it. Placed images migrate onto it with no behaviour change.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] Shared transform session: begin, update matrix, commit, cancel
- [x] Preview always renders from original source
- [x] Commit resamples once and records one undo entry
- [x] Placed-image transform uses it; existing transform-image tests pass unchanged
