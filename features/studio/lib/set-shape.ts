import { useEffect } from "react"

import { MAX_BRUSHES } from "@/convex/lib/brush"

import { IMPORT_SET } from "./brush-import"
import type { LibraryState } from "./brush-store"

/** The slice of `Storage` this needs, so a test can stand one up. */
type KeyValueStorage = Pick<Storage, "getItem" | "setItem">

/** The two libraries, each with sets of its own. */
type Kind = "paint" | "vector"

/** Which rows the artist's sets take up, and nothing of what they are called. */
export type SetShape = Readonly<{
  /** Whether the set for imported brushes is listed. */
  imported: boolean
  /** How many other sets the artist has. */
  own: number
}>

/** What is drawn on a first visit. Only paint brushes are ever imported. */
export const FIRST_SET_SHAPE: Readonly<Record<Kind, SetShape>> = {
  paint: { imported: true, own: 1 },
  vector: { imported: false, own: 1 },
}

const storageKey = (kind: Kind) => `velura.set-shape.${kind}`

/**
 * The sets as they were last read in this browser. The library holds their
 * places until they are read again, and so what is under them does not move
 * when they land.
 */
export function readSetShape(storage: KeyValueStorage, kind: Kind): SetShape {
  try {
    const kept: unknown = JSON.parse(
      storage.getItem(storageKey(kind)) ?? "null"
    )
    const { imported, own } = (kept ?? {}) as Partial<SetShape>
    if (
      typeof imported !== "boolean" ||
      !Number.isInteger(own) ||
      own! < 0 ||
      own! > MAX_BRUSHES
    )
      return FIRST_SET_SHAPE[kind]
    return { imported, own: own! }
  } catch {
    return FIRST_SET_SHAPE[kind]
  }
}

export function keepSetShape<Brush>(
  storage: KeyValueStorage,
  kind: Kind,
  { brushes, loaded }: Pick<LibraryState<Brush>, "brushes" | "loaded">
) {
  if (!loaded) return
  const names = new Set(brushes.map(({ set }) => set))
  const imported = names.delete(IMPORT_SET)
  try {
    storage.setItem(
      storageKey(kind),
      JSON.stringify({ imported, own: names.size } satisfies SetShape)
    )
  } catch {
    // Refused, it costs the next visit a column that moves as they land.
  }
}

/**
 * Keeps the shape of every read, for the next visit to start from. For a store
 * whose reads take time: one kept in this browser is never waited for, and
 * would only put its own shape over the account's.
 */
export function useKeepSetShape<Brush>(kind: Kind, state: LibraryState<Brush>) {
  useEffect(() => keepSetShape(localStorage, kind, state), [kind, state])
}
