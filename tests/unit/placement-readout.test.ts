import { describe, expect, it } from "bun:test"

import type { ImagePlacement } from "@/engine"

import {
  cornerOf,
  degreesOf,
  placedAt,
  quarterTurned,
} from "../../features/studio/lib/placement-readout"

/** A 430 by 220 box with its top left corner at 860, 590, as drawn (40e). */
const box: ImagePlacement = {
  x: 1075,
  y: 700,
  width: 430,
  height: 220,
  rotation: 0,
  flipX: false,
  flipY: false,
}

describe("cornerOf", () => {
  it("reads the top left corner", () => {
    expect(cornerOf(box)).toEqual({ x: 860, y: 590 })
  })

  it("reads the corner seen at the top left of a turned box", () => {
    expect(cornerOf(quarterTurned(box))).toEqual({ x: 965, y: 485 })
  })

  it("reads the same however the box is mirrored", () => {
    expect(cornerOf({ ...box, flipX: true, flipY: true })).toEqual({
      x: 860,
      y: 590,
    })
  })

  it("never reads -0", () => {
    const { x } = cornerOf({ ...box, x: 214.8 })
    expect(Object.is(x, 0)).toBe(true)
  })
})

describe("placedAt", () => {
  it("moves the corner to x, leaving y and the size", () => {
    expect(placedAt(box, { x: 900 })).toEqual({ ...box, x: 1115 })
  })

  it("moves the corner to y, leaving x", () => {
    expect(placedAt(box, { y: -10 })).toEqual({ ...box, y: 100 })
  })

  it("puts what is seen of a turned box where it was typed", () => {
    const turned = placedAt(quarterTurned(box), { x: 0, y: 0 })
    expect(cornerOf(turned)).toEqual({ x: 0, y: 0 })
    expect(turned.x).toBeCloseTo(110)
    expect(turned.y).toBeCloseTo(215)
  })
})

describe("quarterTurned", () => {
  it("turns clockwise about the pivot", () => {
    const turned = quarterTurned(box)
    expect(turned).toMatchObject({ x: 1075, y: 700, width: 430, height: 220 })
    expect(degreesOf(turned.rotation)).toBe(90)
  })

  it("comes back upright after four turns", () => {
    const four = quarterTurned(quarterTurned(quarterTurned(quarterTurned(box))))
    expect(four.rotation).toBeCloseTo(0, 12)
  })
})
