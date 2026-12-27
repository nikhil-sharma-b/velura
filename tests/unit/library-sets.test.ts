import { describe, expect, test } from "bun:test"

import { BUILTIN_BRUSHES, WET_BRUSHES } from "@/engine/brush/presets"
import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
} from "@/engine/brush/vector-brush"
import { brushShelf } from "@/features/studio/lib/brush-shelf"
import type { StoredBrush } from "@/features/studio/lib/brush-store"
import {
  isShippedSetName,
  librarySets,
  moveTargets,
  setHolding,
} from "@/features/studio/lib/library-sets"
import { vectorBrushShelf } from "@/features/studio/lib/vector-brush-shelf"

const pencil = BUILTIN_BRUSHES[0]
const solid = BUILTIN_VECTOR_BRUSHES[0]

let made = 0
function stored<Kind>(set: string, name: string, brush: Kind, order = 0) {
  return { id: `own-${++made}`, name, set, order, brush }
}
const raster = (set: string, name: string, order?: number): StoredBrush =>
  stored(set, name, pencil, order)
const vector = (set: string, name: string): StoredBrush<VectorBrush> =>
  stored(set, name, solid)

const names = (sets: readonly { name: string }[]) =>
  sets.map(({ name }) => name)
const inside = (set: {
  groups: readonly { brushes: readonly { name: string }[] }[]
}) => set.groups.flatMap(({ brushes }) => names(brushes))

describe("the library's sets", () => {
  test("are Favourites, Built-in, Imported, then the artist's own by name", () => {
    const shelf = brushShelf([
      raster("Studies", "A"),
      raster("Imported", "B"),
      raster("My inks", "C"),
    ])
    const sets = librarySets(shelf, [])
    expect(names(sets)).toEqual([
      "Favourites",
      "Built-in",
      "Imported",
      "My inks",
      "Studies",
    ])
    expect(sets.map(({ own }) => own)).toEqual([false, false, true, true, true])
  })

  test("a set with nothing in it shows only while it is kept", () => {
    const shelf = brushShelf([raster("My inks", "C")])
    expect(names(librarySets(shelf, []))).toEqual([
      "Favourites",
      "Built-in",
      "My inks",
    ])
    const kept = librarySets(shelf, [], ["Zines", "Imported", "My inks"])
    expect(names(kept)).toEqual([
      "Favourites",
      "Built-in",
      "Imported",
      "My inks",
      "Zines",
    ])
    expect(kept.map(({ count }) => count).slice(2)).toEqual([0, 1, 0])
  })

  test("Built-in holds every shipped set, the later ones under their names", () => {
    const [, builtin] = librarySets(brushShelf([]), [])
    expect(builtin.groups[0].name).toBeNull()
    expect(inside({ groups: [builtin.groups[0]] })).toEqual(
      names(BUILTIN_BRUSHES)
    )
    expect(builtin.groups[1].name).toBe("Wet")
    expect(inside({ groups: [builtin.groups[1]] })).toEqual(names(WET_BRUSHES))
    expect(builtin.count).toBe(inside(builtin).length)
  })

  test("vector brushes are on the same shelf, in the same sets", () => {
    const shelf = vectorBrushShelf([vector("My inks", "Nib")])
    const sets = librarySets(shelf, ["vector:rope"])
    expect(names(sets)).toEqual(["Favourites", "Built-in", "My inks"])
    expect(sets[1].groups.map(({ name }) => name)).toEqual([
      null,
      "Calligraphy",
      "Pattern",
      "Scatter",
    ])
    expect(sets[1].count).toBe(BUILTIN_VECTOR_BRUSHES.length)
  })

  test("Favourites holds what is starred, shipped or saved, in that order", () => {
    const mine = raster("My inks", "Mine")
    // The account keeps one list for both kinds, so some are not on this shelf.
    const [favourites] = librarySets(brushShelf([mine]), [
      mine.id,
      "vector:rope",
      "deleted",
      pencil.id,
    ])
    expect(inside(favourites)).toEqual(["Mine", pencil.name])
    expect(favourites.count).toBe(2)
  })

  test("an artist's set named Favourites before there were any is its own", () => {
    const sets = librarySets(brushShelf([raster("Favourites", "Old")]), [
      pencil.id,
    ])
    expect(names(sets)).toEqual(["Favourites", "Built-in", "Favourites"])
    expect(sets[0].key).not.toBe(sets[2].key)
    expect(inside(sets[2])).toEqual(["Old"])
  })
})

describe("the set a brush is in", () => {
  const mine = raster("My inks", "Mine")
  const sets = librarySets(brushShelf([mine]), [mine.id, pencil.id])

  test("is where it is kept, not where it is starred", () => {
    expect(setHolding(sets, mine.id).name).toBe("My inks")
    expect(setHolding(sets, WET_BRUSHES[0].id).name).toBe("Built-in")
  })

  test("is Built-in for one that is in none", () => {
    expect(setHolding(sets, "deleted").name).toBe("Built-in")
  })
})

describe("moving a brush to a set", () => {
  test("offers the artist's other sets, empty ones too", () => {
    const mine = raster("My inks", "Mine")
    const shelf = brushShelf([mine, raster("Imported", "Pebbles")])
    const sets = librarySets(shelf, [], ["Zines"])
    expect(names(moveTargets(sets, "My inks"))).toEqual(["Imported", "Zines"])
  })

  test("has nowhere to offer with one set", () => {
    const sets = librarySets(brushShelf([raster("My inks", "Mine")]), [])
    expect(moveTargets(sets, "My inks")).toEqual([])
  })
})

describe("a new set's name", () => {
  const raster = brushShelf([])
  const vector = vectorBrushShelf([])

  test("may not be a shipped set's, however it is written", () => {
    for (const name of ["Built-in", "built-in ", "Wet", "Sketch", "favourites"])
      expect(isShippedSetName(raster, name)).toBe(true)
    for (const name of ["Built-in", "Pens", " scatter"])
      expect(isShippedSetName(vector, name)).toBe(true)
  })

  test("may be anything else", () => {
    for (const name of ["", "My inks", "Imported", "Pens"])
      expect(isShippedSetName(raster, name)).toBe(false)
    expect(isShippedSetName(vector, "Wet")).toBe(false)
  })
})
