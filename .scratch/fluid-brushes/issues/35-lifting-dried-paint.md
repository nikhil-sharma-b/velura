# 35: Lifting dried paint

**What to build:** A brush that rewets paint that has already settled and lifts it, as clean water and a tissue lift dried watercolour. Split from [17](17-blotting-wet-paint.md), which blots paint that is still wet.

This is the part that conflicts with D42. A settle keeps only the tile's pixels: no water, no pigment density, no deposited and suspended split. So to lift dried paint the simulation must get fields back from settled pixels, and there are two ways, each with its cost:

- **A second writer to the tiles.** The step reads settled tiles and changes them with the pen up. D42 rejected this: undo, flush, sync, hashing and the compositor caches all assume pixels stop at a stroke's end.
- **Fields rebuilt from colour.** At pen-down the tiles under the brush are turned back into wet fields (pigment from colour against the paper, by Kubelka–Munk), and the lifted paint settles back through the one writer. Tiles keep one writer, but the inversion is lossy, and staining and non-staining pigment cannot be told apart from colour.

A rewetting brush, one that lays water before or while it absorbs, belongs here, not in 17: laying water on settled paint is the rewet. Ticket 17's blot does nothing on dry tiles, and that is where lifting would come in.

Spec: the fluid brushes PRD's out-of-scope "Rewetting" and follow-up line; the architecture document's deferred row for rewetting, blotting and lifting.

**Blocked by:** [17](17-blotting-wet-paint.md)

**Status:** follow-up (needs its own design before it is ready-for-agent)

- [ ] Design agreed, choosing between a second tile writer and fields rebuilt from colour, and this ticket rewritten with acceptance criteria
