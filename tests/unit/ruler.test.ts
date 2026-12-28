import { describe, expect, test } from "bun:test"

import {
  lineAcross,
  rulerStep,
  rulerTicks,
} from "../../features/studio/lib/ruler"

const labelled = (ticks: ReturnType<typeof rulerTicks>) =>
  ticks.filter((tick) => tick.labelled).map(({ value, at }) => [value, at])

describe("ruler spacing", () => {
  test("numbers are the round step nearest a hundred screen pixels apart", () => {
    expect(rulerStep(1)).toBe(100)
    // At 62% a hundred screen pixels are 161 of the document's.
    expect(rulerStep(0.62)).toBe(160)
    expect(rulerStep(0.25)).toBe(400)
    expect(rulerStep(10)).toBe(10)
  })

  test("they are never so near as to run into each other", () => {
    for (let zoom = 0.02; zoom <= 64; zoom *= 1.03)
      expect(rulerStep(zoom) * zoom).toBeGreaterThan(70)
  })

  test("zoomed right in they are whole pixels, as guides are", () => {
    for (let zoom = 1; zoom <= 64; zoom *= 1.03)
      expect(Number.isInteger(rulerStep(zoom))).toBe(true)
  })
})

describe("ruler ticks", () => {
  test("a ruler along an unturned view reads document pixels from its origin", () => {
    // Screen 0 is document 100; each CSS pixel is half a document pixel.
    const ticks = rulerTicks((s) => 100 + s / 2, 200)
    expect(labelled(ticks)).toEqual([
      [100, 0],
      [150, 100],
      [200, 200],
    ])
  })

  test("four marks lie between one number and the next", () => {
    const ticks = rulerTicks((s) => s, 100).filter(({ at }) => at >= 0)
    expect(ticks.map(({ at }) => at)).toEqual([0, 20, 40, 60, 80, 100])
  })

  test("a number whose mark is just out of view is still there to run into it", () => {
    expect(labelled(rulerTicks((s) => 90 + s, 120))[0]).toEqual([0, -90])
  })

  test("a flipped ruler still finds every label in view", () => {
    const ticks = rulerTicks((s) => 200 - s, 220)
    expect(labelled(ticks)).toEqual([
      [200, 0],
      [100, 100],
      [0, 200],
    ])
  })

  test("a ruler that reads no change has nothing to show", () => {
    expect(rulerTicks(() => 3, 100)).toEqual([])
  })
})

describe("a guide across the view", () => {
  const view = { left: 24, top: 24, right: 200, bottom: 100 }

  test("runs from side to side, and stops at the rulers", () => {
    expect(lineAcross({ x: 0, y: 50 }, { x: 1, y: 50 }, view)).toEqual([
      { x: 24, y: 50 },
      { x: 200, y: 50 },
    ])
    expect(lineAcross({ x: 70, y: 0 }, { x: 70, y: 1 }, view)).toEqual([
      { x: 70, y: 24 },
      { x: 70, y: 100 },
    ])
  })

  test("is not there while it is out of the view or under a ruler", () => {
    expect(lineAcross({ x: 0, y: 12 }, { x: 1, y: 12 }, view)).toBeNull()
    expect(lineAcross({ x: 300, y: 0 }, { x: 300, y: 1 }, view)).toBeNull()
  })

  test("turned with the view, it is cut where it leaves it", () => {
    expect(lineAcross({ x: 40, y: 40 }, { x: 41, y: 41 }, view)).toEqual([
      { x: 24, y: 24 },
      { x: 100, y: 100 },
    ])
    // Past the corner without touching the view.
    expect(lineAcross({ x: 0, y: 30 }, { x: 30, y: 0 }, view)).toBeNull()
  })
})
