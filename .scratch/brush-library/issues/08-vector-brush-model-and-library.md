# 08: Vector brush model, store and picker

**What to build:**
- `VectorBrush` data (`id`, `name`, `kind`, params) with validation.
- A store seam mirroring `brush-store.ts` (Convex + local).
- A vector brush picker in the vector brush tool options, replacing the Solid/Pressure toggle. Those become two built-in `profile` presets.
- Stroke objects keep the brush parameters and a jitter seed they were drawn with. Geometry is derived from spine + brush + seed and re-derived on node edits.
- "Apply brush" restyles selected strokes.
- An editor dialog shell, with a section per kind added by 09–12.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Model + scene validation + Convex schema
- [x] Existing pressure/solid strokes render identically
- [x] Create, rename, duplicate, delete, sync custom vector brushes
- [x] Apply brush to selection is one undo step
- [x] Browser spec: pick a preset, draw, apply another preset to the stroke
