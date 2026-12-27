import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
  type VectorBrushKind,
} from "@/engine/brush/vector-brush"

/** The set the artist's own vector brushes are in. */
export const OWN_VECTOR_SET = "My brushes"

/** The shipped brushes' sets, by the mark each kind makes. */
const SHIPPED: readonly { name: string; kind: VectorBrushKind }[] = [
  { name: "Pens", kind: "profile" },
  { name: "Calligraphy", kind: "calligraphy" },
  { name: "Pattern", kind: "pattern" },
  { name: "Scatter", kind: "scatter" },
]

export type VectorBrushSet = Readonly<{
  name: string
  brushes: readonly VectorBrush[]
}>

/** Every vector brush in its set: the artist's own first, if there are any. */
export function vectorBrushShelf(
  own: readonly VectorBrush[]
): VectorBrushSet[] {
  return [
    ...(own.length > 0 ? [{ name: OWN_VECTOR_SET, brushes: own }] : []),
    ...SHIPPED.map(({ name, kind }) => ({
      name,
      brushes: BUILTIN_VECTOR_BRUSHES.filter((brush) => brush.kind === kind),
    })),
  ]
}

/**
 * The set `brush` belongs to. One that is in none, as it was made from another and
 * never saved or has since been deleted, is looked for among its own kind.
 */
export function homeSet<
  Shelved extends Readonly<{
    name: string
    brushes: readonly Readonly<{ id: string }>[]
  }>,
>(shelf: readonly Shelved[], brush: VectorBrush): Shelved {
  const kin = SHIPPED.find(({ kind }) => kind === brush.kind)
  return (
    shelf.find(({ brushes }) => brushes.some(({ id }) => id === brush.id)) ??
    shelf.find(({ name }) => name === kin?.name) ??
    shelf[0]
  )
}
