# 41: Drips break away from a heavy bead

**What to build:** On a steep board a heavy wash slides down as a sheet and gathers into one straight bead along its downhill edge ([39](39-paint-past-what-the-paper-holds-runs.md)). On paper, that bead gives way in a few places and drips run from them, each with a bead at its tip. The spike ([37](37-spike-do-rivulets-form-past-what-the-paper-holds.md)) found the sim does not make those places itself: momentum, a film's flux, rough paper and a pinned front all left the front straight, because sideways levelling and an isotropic damp front keep it even. A drip needs a place to start that something chooses. That could be a fixed paper property (a per-paper noise of where a bead holds less), the bead's heaviest points along its length, or where the brush lifted. Each must give the same drips on every machine (the PRD's fixed-step rule).

Spec: [19](19-directional-flow.md). Prototype: branch `fluid-brushes/rivulet-spike` (board, bias, `runAt` pinning).

**Blocked by:** [39](39-paint-past-what-the-paper-holds-runs.md)

**Status:** follow-up (found by the spike, 37; needs its own design before it is ready-for-agent)

- [ ] Design agreed and this ticket rewritten with acceptance criteria
