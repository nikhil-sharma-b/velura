import { describe, expect, test } from "bun:test"

import {
  FIRST_SHAPE,
  keepShape,
  readShape,
} from "@/features/color/lib/palette-shape"

function fakeStorage(seed?: string) {
  let stored = seed ?? null
  return {
    getItem: () => stored,
    setItem: (_: string, value: string) => void (stored = value),
  }
}

describe("the shape palettes had when they were last read", () => {
  test("is a row of 8 and one palette of 5 on a first visit", () => {
    expect(readShape(fakeStorage())).toEqual({ recent: 8, palettes: [5] })
  })

  test("comes back as it was kept, and only as counts", () => {
    const storage = fakeStorage()
    keepShape(storage, {
      recent: ["#111111", "#222222", "#333333"],
      palettes: [
        { id: "a", name: "Dusk", colors: ["#111111", "#222222"] },
        { id: "b", name: "Sumi", colors: [] },
      ],
      loaded: true,
    })
    expect(readShape(storage)).toEqual({ recent: 3, palettes: [2, 0] })
    expect(storage.getItem()).not.toContain("Dusk")
  })

  test("holds no more recent colours than the picker shows", () => {
    const storage = fakeStorage()
    const recent = Array.from({ length: 12 }, () => "#111111")
    keepShape(storage, { recent, palettes: [], loaded: true })
    expect(readShape(storage)).toEqual({ recent: 8, palettes: [] })
  })

  test("nothing is kept of a read still outstanding", () => {
    const storage = fakeStorage()
    keepShape(storage, { recent: [], palettes: [], loaded: false })
    expect(readShape(storage)).toEqual(FIRST_SHAPE)
  })

  test("what cannot be read is a first visit", () => {
    for (const bad of [
      "{",
      "null",
      "[]",
      '{"recent":-1,"palettes":[]}',
      '{"recent":2,"palettes":[1e9]}',
      '{"recent":2,"palettes":"5"}',
    ])
      expect(readShape(fakeStorage(bad))).toEqual(FIRST_SHAPE)
    const refusing = {
      getItem(): string {
        throw new Error("refused")
      },
      setItem() {
        throw new Error("refused")
      },
    }
    expect(readShape(refusing)).toEqual(FIRST_SHAPE)
    expect(() =>
      keepShape(refusing, { recent: [], palettes: [], loaded: true })
    ).not.toThrow()
  })
})
