import { describe, expect, test } from "bun:test"

import { BUILTIN_BRUSHES } from "@/engine/brush/presets"
import type { StoredBrush } from "@/features/studio/lib/brush-store"
import {
  FIRST_SET_SHAPE,
  keepSetShape,
  readSetShape,
} from "@/features/studio/lib/set-shape"

function fakeStorage(seed: Record<string, string> = {}) {
  const stored = new Map(Object.entries(seed))
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    all: () => [...stored.values()].join(),
  }
}

const read = (...sets: string[]) => ({
  loaded: true,
  brushes: sets.map((set, order): StoredBrush => ({
    id: `own-${order}`,
    name: "Brush",
    set,
    order,
    brush: BUILTIN_BRUSHES[0],
  })),
})

describe("the sets a library had when it was last read", () => {
  test("are Imported and one more on a first visit, where brushes can be imported", () => {
    const storage = fakeStorage()
    expect(readSetShape(storage, "paint")).toEqual({ imported: true, own: 1 })
    expect(readSetShape(storage, "vector")).toEqual({ imported: false, own: 1 })
  })

  test("come back as they were kept, each once and only as counts", () => {
    const storage = fakeStorage()
    keepSetShape(
      storage,
      "paint",
      read("My inks", "Imported", "My inks", "Dry")
    )
    expect(readSetShape(storage, "paint")).toEqual({ imported: true, own: 2 })
    expect(storage.all()).not.toContain("inks")
    keepSetShape(storage, "paint", read())
    expect(readSetShape(storage, "paint")).toEqual({ imported: false, own: 0 })
  })

  test("are kept apart for the two libraries", () => {
    const storage = fakeStorage()
    keepSetShape(storage, "vector", read("Nibs", "Pens", "Quills"))
    expect(readSetShape(storage, "vector")).toEqual({ imported: false, own: 3 })
    expect(readSetShape(storage, "paint")).toEqual(FIRST_SET_SHAPE.paint)
  })

  test("nothing is kept of a read still outstanding", () => {
    const storage = fakeStorage()
    keepSetShape(storage, "paint", { ...read(), loaded: false })
    expect(readSetShape(storage, "paint")).toEqual(FIRST_SET_SHAPE.paint)
  })

  test("what cannot be read is a first visit", () => {
    for (const bad of [
      "{",
      "null",
      "[]",
      '{"imported":true}',
      '{"imported":1,"own":1}',
      '{"imported":true,"own":-1}',
      '{"imported":true,"own":1.5}',
      '{"imported":true,"own":100000}',
    ])
      expect(
        readSetShape(fakeStorage({ "velura.set-shape.paint": bad }), "paint")
      ).toEqual(FIRST_SET_SHAPE.paint)
  })

  test("storage that refuses is a first visit too, and breaks nothing", () => {
    const refusing = {
      getItem: (): string => {
        throw new Error("denied")
      },
      setItem: () => {
        throw new Error("denied")
      },
    }
    keepSetShape(refusing, "paint", read("My inks"))
    expect(readSetShape(refusing, "paint")).toEqual(FIRST_SET_SHAPE.paint)
  })
})
