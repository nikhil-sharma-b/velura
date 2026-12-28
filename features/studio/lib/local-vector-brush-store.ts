"use client"

import { useSyncExternalStore } from "react"

import {
  DEFAULT_BRUSH_SET,
  nextOrderIn,
  normaliseSetName,
} from "@/convex/lib/brush"
import { parseVectorBrush, type VectorBrush } from "@/engine/brush/vector-brush"

import type { StoredBrush } from "./brush-store"
import { byOrder, moved, readFavourites, starred } from "./local-shelf"
import type { VectorBrushLibrary, VectorBrushStore } from "./vector-brush-store"

const KEY = "velura.vector-brushes"
const MAX_VECTOR_BRUSHES = 500

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">
type Stored = StoredBrush<VectorBrush>

/** `brush` on the shelf: the row and the definition say one id and one name. */
function shelved(
  brush: VectorBrush,
  { id, set, order }: Pick<Stored, "id" | "set" | "order">
): Stored {
  const own = parseVectorBrush({ ...brush, id })
  return { id, name: own.name, set, order, brush: own }
}

function read(storage: KeyValueStorage | undefined): VectorBrushLibrary {
  let saved: unknown
  try {
    saved = JSON.parse(storage?.getItem(KEY) ?? "null")
  } catch {
    /* Unreadable browser storage is an empty library. */
  }
  // Before vector brushes had sets the key held the brushes themselves, in a
  // list: they are in the artist's default set, in that order.
  const rows: unknown = Array.isArray(saved)
    ? saved.map((brush: VectorBrush, order) => ({
        id: brush?.id,
        set: DEFAULT_BRUSH_SET,
        order,
        brush,
      }))
    : (saved as { brushes?: unknown } | null)?.brushes
  const brushes = (Array.isArray(rows) ? rows : []).flatMap((row: Stored) => {
    try {
      return [
        shelved(row.brush, {
          id: row.id,
          set: normaliseSetName(row.set),
          order: Number.isFinite(row.order) ? Number(row.order) : 0,
        }),
      ]
    } catch {
      return []
    }
  })
  return {
    brushes: byOrder(brushes),
    favourites: readFavourites(
      (saved as { favourites?: unknown } | null)?.favourites
    ),
    loaded: true,
  }
}

export function createLocalVectorBrushes(storage?: KeyValueStorage) {
  let state = read(storage)
  const listeners = new Set<() => void>()
  function commit(next: Partial<VectorBrushLibrary>) {
    state = {
      ...state,
      ...next,
      brushes: byOrder(next.brushes ?? state.brushes),
    }
    try {
      storage?.setItem(
        KEY,
        JSON.stringify({ brushes: state.brushes, favourites: state.favourites })
      )
    } catch {
      /* Keep session edits if storage is full. */
    }
    for (const listener of listeners) listener()
  }
  /** Puts another definition in a brush's place. */
  function redefine(id: string, define: (was: VectorBrush) => VectorBrush) {
    commit({
      brushes: state.brushes.map((stored) =>
        stored.id === id ? shelved(define(stored.brush), stored) : stored
      ),
    })
  }
  return {
    read: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async save(name: string, set: string, brush: VectorBrush) {
      if (state.brushes.length >= MAX_VECTOR_BRUSHES)
        throw new Error(
          `A library holds at most ${MAX_VECTOR_BRUSHES} vector brushes.`
        )
      const id = crypto.randomUUID()
      const shelf = normaliseSetName(set)
      const order = nextOrderIn(state.brushes, shelf)
      commit({
        brushes: [
          ...state.brushes,
          shelved({ ...brush, name }, { id, set: shelf, order }),
        ],
      })
      return id
    },
    async update(id: string, brush: VectorBrush) {
      redefine(id, () => brush)
    },
    async rename(id: string, name: string) {
      redefine(id, (brush) => ({ ...brush, name }))
    },
    async remove(id: string) {
      commit({
        brushes: state.brushes.filter((stored) => stored.id !== id),
        favourites: starred(state.favourites, id, false),
      })
    },
    async move(id: string, set: string, index: number) {
      commit({ brushes: moved(state.brushes, id, set, index) })
    },
    async setFavourite(id: string, favourite: boolean) {
      commit({ favourites: starred(state.favourites, id, favourite) })
    },
    /** Drops what has been carried into an account (41). */
    keepOnly(brushes: readonly Stored[], favourites: readonly string[]) {
      commit({ brushes, favourites })
    },
  }
}

export function createLocalVectorBrushStore(
  storage?: KeyValueStorage
): VectorBrushStore {
  if (!storage) {
    try {
      storage = globalThis.localStorage
    } catch {
      /* Storage may be disabled. */
    }
  }
  const local = createLocalVectorBrushes(storage)
  return {
    ...local,
    useVectorBrushLibrary: () =>
      useSyncExternalStore(local.subscribe, local.read, local.read),
  }
}
