import { describe, expect, test } from "bun:test"

import { DEFAULT_BRUSH_SET } from "@/convex/lib/brush"
import { BUILTIN_VECTOR_BRUSHES } from "@/engine/brush/vector-brush"
import { createLocalVectorBrushes } from "@/features/studio/lib/local-vector-brush-store"

const KEY = "velura.vector-brushes"

/** Enough of the Storage interface to stand in for `localStorage`. */
function fakeStorage(seed: Record<string, string> = {}) {
  const entries = new Map(Object.entries(seed))
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
  }
}

const solid = BUILTIN_VECTOR_BRUSHES[0]

const shelved = (local: ReturnType<typeof createLocalVectorBrushes>) =>
  local.read().brushes.map(({ set, name }) => [set, name])

describe("vector brushes kept in this browser", () => {
  test("those saved before there were sets are in My brushes, as they were", async () => {
    // What this key held then: the brushes themselves, in a list.
    const storage = fakeStorage({
      [KEY]: JSON.stringify([
        { ...solid, id: "a", name: "First" },
        { ...solid, id: "b", name: "Second" },
        { id: "c", name: "No longer a brush" },
      ]),
    })
    const local = createLocalVectorBrushes(storage)
    await local.save("Third", "", solid)
    for (const read of [local, createLocalVectorBrushes(storage)]) {
      expect(shelved(read)).toEqual([
        [DEFAULT_BRUSH_SET, "First"],
        [DEFAULT_BRUSH_SET, "Second"],
        [DEFAULT_BRUSH_SET, "Third"],
      ])
      expect(read.read().brushes[0]).toMatchObject({
        id: "a",
        brush: { ...solid, id: "a", name: "First" },
      })
      expect(read.read().favourites).toEqual([])
    }
  })

  test("sets, order and favourites survive a reload", async () => {
    const storage = fakeStorage()
    const local = createLocalVectorBrushes(storage)
    const loose = await local.save("Loose", "", solid)
    await local.save("Fine", "My inks", solid)
    await local.save("Broad", "My inks", solid)
    await local.move(loose, "My inks", 1)
    await local.setFavourite("vector:rope", true)
    await local.setFavourite(loose, true)

    const reopened = createLocalVectorBrushes(storage)
    expect(shelved(reopened)).toEqual([
      ["My inks", "Fine"],
      ["My inks", "Loose"],
      ["My inks", "Broad"],
    ])
    expect(reopened.read().favourites).toEqual(["vector:rope", loose])
  })

  test("a brush is named by its row wherever it was renamed", async () => {
    const local = createLocalVectorBrushes(fakeStorage())
    const id = await local.save("My pen", "", solid)
    expect(local.read().brushes[0].brush).toMatchObject({ id, name: "My pen" })
    await local.rename(id, " My   ink ")
    expect(local.read().brushes[0]).toMatchObject({
      name: "My ink",
      brush: { id, name: "My ink" },
    })
    // The editor names a brush in its definition.
    await local.update(id, { ...solid, name: "My nib" })
    expect(local.read().brushes[0]).toMatchObject({
      name: "My nib",
      brush: { id, name: "My nib" },
    })
  })

  test("a deleted brush takes its star with it", async () => {
    const local = createLocalVectorBrushes(fakeStorage())
    const id = await local.save("Mine", "", solid)
    await local.setFavourite(id, true)
    await local.setFavourite("vector:rope", true)
    await local.remove(id)
    expect(local.read()).toMatchObject({
      brushes: [],
      favourites: ["vector:rope"],
    })
  })
})
