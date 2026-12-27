import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
  type VectorBrushKind,
} from "@/engine/brush/vector-brush"

import { type BrushSet, ownSets, shippedSets } from "./brush-shelf"
import type { StoredBrush } from "./brush-store"

/** The shipped brushes' sets, by the mark each kind makes. */
const SHIPPED: readonly { name: string; kind: VectorBrushKind }[] = [
  { name: "Pens", kind: "profile" },
  { name: "Calligraphy", kind: "calligraphy" },
  { name: "Pattern", kind: "pattern" },
  { name: "Scatter", kind: "scatter" },
]

/** Every vector brush in its set: the artist's own first, if there are any. */
export function vectorBrushShelf(
  stored: readonly StoredBrush<VectorBrush>[]
): BrushSet<VectorBrush>[] {
  return [
    ...ownSets(stored),
    ...shippedSets(
      SHIPPED.map(({ name, kind }) => ({
        name,
        brushes: BUILTIN_VECTOR_BRUSHES.filter((brush) => brush.kind === kind),
      }))
    ),
  ]
}

/**
 * The set `brush` belongs to. One that is in none, as it was made from another and
 * never saved or has since been deleted, is looked for among its own kind.
 */
export function homeSet(
  shelf: readonly BrushSet<VectorBrush>[],
  brush: VectorBrush
): BrushSet<VectorBrush> {
  const kin = SHIPPED.find(({ kind }) => kind === brush.kind)
  return (
    shelf.find(({ brushes }) => brushes.some(({ id }) => id === brush.id)) ??
    shelf.find(({ name }) => name === kin?.name) ??
    shelf[0]
  )
}
