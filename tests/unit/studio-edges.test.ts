import { afterAll, beforeEach, describe, expect, test } from "bun:test"

import {
  edgePreference,
  edgesWithin,
  pinEdge,
  readPinnedEdges,
  stripAt,
} from "../../features/studio/lib/studio-edges"

const entries = new Map<string, string>()
const original = globalThis.localStorage
afterAll(() => {
  globalThis.localStorage = original
})
const storage = {
  getItem: (key: string) => entries.get(key) ?? null,
  setItem: (key: string, value: string) => void entries.set(key, value),
  removeItem: (key: string) => void entries.delete(key),
} as Storage
globalThis.localStorage = storage

beforeEach(() => {
  globalThis.localStorage = storage
  edgePreference.connect(null)
  edgePreference.forget()
  // The files share one process, and a choice made in another with no storage
  // is still held in memory: writing one over it and clearing that forgets it.
  edgePreference.write([])
  entries.clear()
})

describe("pinned edges", () => {
  test("none are, until one is pinned", () => {
    expect(readPinnedEdges()).toEqual([])
  })

  test("a pin is kept on this device, as a reload would read it", () => {
    pinEdge("bottom", true)
    pinEdge("left", true)
    expect(JSON.parse(entries.get("velura.edges")!)).toEqual(["left", "bottom"])
    expect(readPinnedEdges()).toEqual(["left", "bottom"])
    pinEdge("bottom", false)
    expect(readPinnedEdges()).toEqual(["left"])
  })

  test("reading twice gives the same list, as a store's snapshot must", () => {
    pinEdge("top", true)
    expect(readPinnedEdges()).toBe(readPinnedEdges())
  })

  test("anything else stored is passed over", () => {
    entries.set("velura.edges", JSON.stringify(["right", "middle", 3]))
    expect(readPinnedEdges()).toEqual(["right"])
    entries.set("velura.edges", "{not json")
    expect(readPinnedEdges()).toEqual([])
    entries.set("velura.edges", JSON.stringify({ left: true }))
    expect(readPinnedEdges()).toEqual([])
  })

  test("signed in, a pin goes to the account as the whole set", () => {
    const sent: (readonly string[])[] = []
    edgePreference.settle(["left"])
    edgePreference.connect((edges) => sent.push(edges))
    pinEdge("top", true)
    pinEdge("left", false)
    pinEdge("top", false)
    expect(sent).toEqual([["left", "top"], ["top"], []])
  })

  test("pins made signed out go to an account that has none, and give way to one that has", async () => {
    pinEdge("top", true)
    const sent: (readonly string[])[] = []
    edgePreference.connect((edges) => sent.push(edges))
    edgePreference.settle(null)
    expect(sent).toEqual([["top"]])
    await Bun.sleep(0)

    edgePreference.connect(null)
    edgePreference.forget()
    expect(readPinnedEdges()).toEqual([])
    pinEdge("bottom", true)
    edgePreference.connect((edges) => sent.push(edges))
    edgePreference.settle([])
    expect(readPinnedEdges()).toEqual([])
    expect(sent).toHaveLength(1)
  })

  test("with no storage a pin still holds until the page goes", () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error("denied")
      },
      setItem: () => {
        throw new Error("denied")
      },
    } as unknown as Storage
    pinEdge("top", true)
    expect(readPinnedEdges()).toEqual(["top"])
    pinEdge("top", false)
    expect(readPinnedEdges()).toEqual([])
  })
})

/** A 1000 by 600 studio whose top left is at (0, 0). */
const studio = { left: 0, top: 0, right: 1000, bottom: 600 }

describe("the strip along each edge", () => {
  test("is 24 px deep", () => {
    expect(stripAt({ x: 23, y: 300 }, studio)).toBe("left")
    expect(stripAt({ x: 24, y: 300 }, studio)).toBeNull()
    expect(stripAt({ x: 977, y: 300 }, studio)).toBe("right")
    expect(stripAt({ x: 976, y: 300 }, studio)).toBeNull()
    expect(stripAt({ x: 500, y: 23 }, studio)).toBe("top")
    expect(stripAt({ x: 500, y: 577 }, studio)).toBe("bottom")
    expect(stripAt({ x: 500, y: 300 }, studio)).toBeNull()
  })

  test("goes to the nearer edge in a corner", () => {
    expect(stripAt({ x: 4, y: 12 }, studio)).toBe("left")
    expect(stripAt({ x: 12, y: 4 }, studio)).toBe("top")
  })

  test("starts past the rulers, which count as the edge they lie along", () => {
    expect(stripAt({ x: 43, y: 300 }, studio, 20)).toBe("left")
    expect(stripAt({ x: 44, y: 300 }, studio, 20)).toBeNull()
    expect(stripAt({ x: 5, y: 300 }, studio, 20)).toBe("left")
    expect(stripAt({ x: 977, y: 300 }, studio, 20)).toBe("right")
    expect(stripAt({ x: 976, y: 300 }, studio, 20)).toBeNull()
  })
})

test("the pointer is within an edge until it is well clear of its tools", () => {
  expect(edgesWithin({ x: 219, y: 300 }, studio)).toEqual(["left"])
  expect(edgesWithin({ x: 220, y: 300 }, studio)).toEqual([])
  expect(edgesWithin({ x: 801, y: 300 }, studio)).toEqual(["right"])
  expect(edgesWithin({ x: 500, y: 119 }, studio)).toEqual(["top"])
  expect(edgesWithin({ x: 500, y: 461 }, studio)).toEqual(["bottom"])
  expect(edgesWithin({ x: 100, y: 100 }, studio)).toEqual(["left", "top"])
  expect(edgesWithin({ x: 239, y: 300 }, studio, 20)).toEqual(["left"])
})
