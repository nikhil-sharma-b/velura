import { describe, expect, test } from "bun:test"

import {
  BUILTIN_BRUSHES,
  DEFAULT_LIBRARY_BRUSH_ID,
} from "@/engine/brush/presets"
import {
  BUILTIN_SET,
  brushShelf,
  copyName,
  duplicateOf,
  newBrushFrom,
  resolveLibraryBrush,
  searchShelf,
} from "@/features/studio/lib/brush-shelf"
import type { StoredBrush } from "@/features/studio/lib/brush-store"

const pencil = BUILTIN_BRUSHES[0]

function stored(over: Partial<StoredBrush> = {}): StoredBrush {
  return {
    id: "s1",
    name: "Mine",
    set: "Inks",
    order: 0,
    brush: { ...pencil, id: "s1", name: "Mine" },
    ...over,
  }
}

describe("the shelf", () => {
  test("opens on the built-ins, so there is something to paint with at once", () => {
    const shelf = brushShelf([])
    expect(shelf[0].name).toBe(BUILTIN_SET)
    expect(shelf[0].brushes.length).toBe(BUILTIN_BRUSHES.length)
    expect(shelf[0].brushes.every((entry) => entry.builtin)).toBe(true)
  })

  test("groups saved brushes into their sets, in the order they were placed", () => {
    const shelf = brushShelf([
      stored({ id: "b", name: "Second", set: "Inks", order: 1 }),
      stored({ id: "a", name: "First", set: "Inks", order: 0 }),
      stored({ id: "c", name: "Other", set: "Washes", order: 0 }),
    ])
    const inks = shelf.find((set) => set.name === "Inks")!
    expect(inks.brushes.map((entry) => entry.name)).toEqual(["First", "Second"])
    expect(shelf.filter((set) => !set.builtin).map((set) => set.name)).toEqual([
      "Inks",
      "Washes",
    ])
    expect(shelf[0].name).toBe(BUILTIN_SET)
    expect(inks.brushes.every((entry) => entry.builtin)).toBe(false)
  })
})

describe("a built-in", () => {
  test("cannot be destroyed", () => {
    const shelf = brushShelf([])
    expect(shelf[0].brushes.every((entry) => entry.deletable)).toBe(false)
    const own = brushShelf([stored()]).find((set) => !set.builtin)!
    expect(own.brushes[0].deletable).toBe(true)
  })

  test("duplicates into a set of the artist's own", () => {
    const copy = duplicateOf(
      {
        id: pencil.id,
        name: pencil.name,
        set: BUILTIN_SET,
        brush: pencil,
        builtin: true,
        deletable: false,
      },
      []
    )
    expect(copy.set).not.toBe(BUILTIN_SET)
    expect(copy.name).toBe(`${pencil.name} copy`)
    // The copy is a brush in its own right, not a reference back to the
    // original: editing it must not be able to reach the built-in.
    expect(copy.brush).toEqual(pencil)
    expect(copy.brush).not.toBe(pencil)
  })
})

describe("copy names", () => {
  test("say what they came from and do not collide", () => {
    expect(copyName("Pencil", [])).toBe("Pencil copy")
    // A name may be 100 characters, and a copy's has to fit in that too.
    const long = "n".repeat(100)
    const first = copyName(long, [])
    expect(first).toMatch(/^n+ copy$/)
    expect(first.length).toBeLessThanOrEqual(100)
    expect(copyName(long, [first]).length).toBeLessThanOrEqual(100)
    expect(copyName("Pencil", ["Pencil copy"])).toBe("Pencil copy 2")
    expect(copyName("Pencil", ["Pencil copy", "Pencil copy 2"])).toBe(
      "Pencil copy 3"
    )
  })
})

describe("resolving a brush by id", () => {
  test("finds built-ins and saved brushes, and nothing else", () => {
    const saved = stored()
    expect(resolveLibraryBrush(DEFAULT_LIBRARY_BRUSH_ID, [saved])?.name).toBe(
      "Pencil"
    )
    expect(resolveLibraryBrush("s1", [saved])?.name).toBe("Mine")
    expect(resolveLibraryBrush("gone", [saved])).toBeUndefined()
  })

  test("gives a saved brush the row's name and id, not the definition's", () => {
    // A definition saved under one name and renamed later must answer to the
    // row: the row is what the artist can see and change.
    const saved = stored({ name: "Renamed" })
    expect(resolveLibraryBrush("s1", [saved])).toMatchObject({
      id: "s1",
      name: "Renamed",
    })
  })
})

describe("searching the shelf", () => {
  test("an empty query leaves the shelf as it is", () => {
    const shelf = brushShelf([stored()])
    expect(searchShelf(shelf, "  ")).toEqual(shelf)
  })

  test("finds built-ins, ported brushes and the artist's own by name, ignoring case", () => {
    const shelf = brushShelf([stored({ name: "My Chalk" })])
    const found = searchShelf(shelf, "CHALK")
    const names = found.flatMap((set) => set.brushes.map((entry) => entry.name))
    expect(names).toContain("Chalk Grainy")
    expect(names).toContain("My Chalk")
    expect(names.every((name) => name.toLowerCase().includes("chalk"))).toBe(
      true
    )
  })

  test("drops sets with nothing matching", () => {
    const found = searchShelf(brushShelf([stored()]), "Mine")
    expect(found.map((set) => set.name)).toEqual(["Inks"])
  })
})

describe("saving the brush in the hand as a new one", () => {
  test("names it after the brush it came from, beside that brush", () => {
    const mine = stored()
    expect(newBrushFrom(mine.brush, [mine])).toEqual({
      name: "Mine copy",
      set: "Inks",
    })
    const copy = stored({ id: "s2", name: "Mine copy" })
    expect(newBrushFrom(mine.brush, [mine, copy]).name).toBe("Mine copy 2")
  })

  test("puts one made from a built-in brush among the artist's own", () => {
    expect(newBrushFrom(pencil, [stored()])).toEqual({
      name: "Pencil copy",
      set: "My brushes",
    })
  })
})
