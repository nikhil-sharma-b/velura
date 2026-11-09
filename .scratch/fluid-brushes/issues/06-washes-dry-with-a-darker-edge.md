# 06: Washes dry with a darker edge

**What to build:** Water evaporates faster near the edge of the damp area, where "near" looks a few cells out so the rim is a band. Water flows outward to replace it and carries pigment with it, so a wash dries with a darker rim. The brush's `edge` sets how much faster the rim dries; at zero a wash dries flat.

Spec: the fluid brushes PRD in the design docs. Prototype: branch `fluid-brushes/prototype`.

**Blocked by:** [02](02-paint-stays-wet-and-bleeds.md)

**Status:** done

- [x] A wash left to dry is darker at its rim than at its centre, by pixels read back through the engine facade
- [x] With `edge` at zero the rim and the centre match within tolerance
- [x] The rim follows the outline of the wash, including where it meets dried paint only at the wash's own edge
- [x] The rounded ends of a stroke rim as its sides do, or the ticket records why not and what [12](12-built-in-fluid-brushes.md) must tune
- [x] The golden image from 01 is regenerated deliberately if it changes

**As built:** the rule is the prototype's: a cell looks next door and six cells out (its `edgeR`). `MAX_EDGE` is twelve, so a brush's `edge` of a half is the prototype's default `edgeK` of six, and at full `edge` the very edge of the damp area dries thirteen times as fast as its middle. A cell past the document counts as damp, so a wash that runs off the canvas has no rim along the canvas's edge. The golden image from 01 did not change: its stroke is dried at once, before a step runs.

**Rounded ends:** both ends of a stroke rim. The rim there is about three times as dark as the wash just inside it, where a side's is about six times its centre, and about a third as dark as a side's outright: a stroke's ends are laid thinner than its middle, so there is less pigment to gather.

**For [12](12-built-in-fluid-brushes.md) to tune:** the rim is strong, not thin. A thin wash at `edge` one and `drying` a half ends with about a third of its pigment left in its middle, since a slow wash has long to feed its rim; `MAX_EDGE` and `EDGE_REACH` are untuned by eye. The ends rim more weakly than the sides.

**Follow-up:** [25](25-a-body-settled-early-leaves-no-rim-inside-the-wash.md).
