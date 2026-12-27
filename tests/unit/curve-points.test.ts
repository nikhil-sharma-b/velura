import { describe, expect, test } from "bun:test"

import { type Curve, sampleCurve } from "@/engine/brush/curve"
import { addPoint, movePoint, removePoint } from "@/lib/curve-points"

const LINE: Curve = [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
]
const BENT: Curve = [
  { x: 0, y: 0 },
  { x: 0.4, y: 0.2 },
  { x: 0.7, y: 0.7 },
  { x: 1, y: 1 },
]

describe("the points of a response curve", () => {
  test("one added on the line lands on it, between its neighbours", () => {
    const added = addPoint(BENT, 0.55)
    expect(added?.index).toBe(2)
    expect(added?.points).toHaveLength(5)
    expect(added?.points[2].x).toBe(0.55)
    expect(added?.points[2].y).toBeCloseTo(sampleCurve(BENT, 0.55), 3)
  })

  test("one is not added on top of another, or past an end", () => {
    expect(addPoint(BENT, 0.41)).toBeNull()
    expect(addPoint(LINE, 0)).toBeNull()
    expect(addPoint(LINE, 1)).toBeNull()
  })

  test("one moved stays between its neighbours and inside the square", () => {
    expect(movePoint(BENT, 1, { x: 0.5, y: 0.3 })[1]).toEqual({
      x: 0.5,
      y: 0.3,
    })
    expect(movePoint(BENT, 1, { x: 0.9, y: 1.4 })[1]).toEqual({
      x: 0.68,
      y: 1,
    })
    expect(movePoint(BENT, 2, { x: 0, y: -1 })[2]).toEqual({ x: 0.42, y: 0 })
  })

  test("one with no room either side moves up and down only", () => {
    // As a curve read from a Krita preset may be.
    const tight: Curve = [
      { x: 0, y: 0 },
      { x: 0.5, y: 0.2 },
      { x: 0.505, y: 0.5 },
      { x: 0.51, y: 0.8 },
      { x: 1, y: 1 },
    ]
    expect(movePoint(tight, 2, { x: 0.2, y: 0.4 })[2]).toEqual({
      x: 0.505,
      y: 0.4,
    })
  })

  test("an end moves up and down only", () => {
    expect(movePoint(BENT, 0, { x: 0.3, y: 0.25 })[0]).toEqual({
      x: 0,
      y: 0.25,
    })
    expect(movePoint(BENT, 3, { x: 0.3, y: 0.25 })[3]).toEqual({
      x: 1,
      y: 0.25,
    })
  })

  test("any but the two ends can be taken away", () => {
    expect(removePoint(BENT, 1)).toEqual([BENT[0], BENT[2], BENT[3]])
    expect(removePoint(BENT, 0)).toBeNull()
    expect(removePoint(BENT, 3)).toBeNull()
  })
})
