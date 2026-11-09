# 13: Colour jitter on wet brushes

**What to build:** A wet brush with hue, saturation or lightness jitter lays varied colour. Until now a wet brush ignores its colour settings. With the reservoir (07) the brush's colour is loaded once at pen-down, so decide what jitter means: a jittered load per stroke, a reservoir filled unevenly so bristles differ, or fresh jittered paint fed in as the stroke goes. Only laid paint is jittered, never dragged paint.

Follow-up to the live brushes milestone, not built in it. Spec: the live brushes PRD in the design docs.

**Blocked by:** [07](07-brush-reservoir.md)

**Status:** completed

- [x] What jitter means for a reservoir brush is decided and recorded in the architecture document
- [x] A wet brush with colour jitter lays varied colour, deterministic under a fixed seed
- [x] The hue, saturation and lightness dynamics targets reach a wet dab
- [x] Dragged paint is not jittered, only laid paint

**Implemented:** the first wet dab tints the clean reservoir load once per stroke using hue, saturation and lightness dynamics scaled by the brush colour bases. Seeded loads vary between marks; later dabs and picked-up paint are not recoloured. The decision is recorded in architecture §6.2. Flow-zero blenders and smudge remain unjittered.

**Validation:** typecheck, lint, formatting, production build and 1,360 unit tests pass. The full browser run recorded 595 passed, one skipped and two failures; both failing cases passed in the final 29-test wet-handling/composite rerun (one was an obsolete assertion cached before its update). The 17 focused colour/wet checks pass. Standards and Spec reviews have no remaining findings.

**PR:** [#76](https://github.com/nikhil-sharma-b/velura/pull/76) to `dev`. Final CI is green on `4407d8c`, including all six browser shards and the required `ci` check.

**Updated with #75:** merged `dev` in `6e59548`; retained dirty loads keep their colour and extent, and jitter applies only to a fresh clean load. The integration regression passes. [Final merge CI](https://github.com/nikhil-sharma-b/velura/actions/runs/38103923748) is green, including all six browser shards and the required `ci` check.
