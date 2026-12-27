import { reorderBrushes } from "@/convex/lib/brush"

import type { StoredBrush } from "./brush-store"

/**
 * The rules the two libraries kept in this browser share, whatever kind of
 * brush is on the shelf. The account has the same ones in its mutations.
 */

/** The shelf order: within a set, what `reorderBrushes` numbered. */
export function byOrder<Kind>(
  brushes: readonly StoredBrush<Kind>[]
): StoredBrush<Kind>[] {
  return [...brushes].sort((a, b) => a.order - b.order)
}

/** The brushes with one of them put in a set, at a place counted from the top. */
export function moved<Kind>(
  brushes: readonly StoredBrush<Kind>[],
  id: string,
  set: string,
  index: number
): StoredBrush<Kind>[] {
  const changes = new Map(
    reorderBrushes(brushes, id, set, index).map((change) => [change.id, change])
  )
  return brushes.map((brush) => {
    const change = changes.get(brush.id)
    return change ? { ...brush, set: change.set, order: change.order } : brush
  })
}

/** The favourites with a brush starred, or not: starred twice is starred once. */
export function starred(
  favourites: readonly string[],
  id: string,
  favourite: boolean
): readonly string[] {
  if (favourites.includes(id) === favourite) return favourites
  return favourite
    ? [...favourites, id]
    : favourites.filter((each) => each !== id)
}

export function readFavourites(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [
    ...new Set(value.filter((id): id is string => typeof id === "string")),
  ]
}
