import { describe, expect, test } from "bun:test"

import type { ImagePlacement } from "@/engine"
import {
  degreesOf,
  resizedPlacement,
} from "@/features/studio/lib/placement-readout"
import { selectionCursor } from "@/features/studio/lib/tool-cursor"
import { heldMode } from "@/features/studio/lib/use-held-mode"

const keys = (...held: ("altKey" | "ctrlKey" | "metaKey" | "shiftKey")[]) => ({
  altKey: held.includes("altKey"),
  ctrlKey: held.includes("ctrlKey"),
  metaKey: held.includes("metaKey"),
  shiftKey: held.includes("shiftKey"),
})

describe("the mode the held keys ask for", () => {
  test("is none, add, subtract or intersect", () => {
    expect(heldMode(keys())).toBeNull()
    expect(heldMode(keys("shiftKey"))).toBe("add")
    expect(heldMode(keys("altKey"))).toBe("subtract")
    expect(heldMode(keys("shiftKey", "altKey"))).toBe("intersect")
  })

  test("is none for a shortcut on its way", () => {
    expect(heldMode(keys("shiftKey", "metaKey"))).toBeNull()
    expect(heldMode(keys("altKey", "ctrlKey"))).toBeNull()
  })
})

describe("the angle a box reads", () => {
  const turned = (degrees: number) => degreesOf((degrees * Math.PI) / 180)

  test("is in whole degrees either way of upright", () => {
    expect(turned(15)).toBe(15)
    expect(turned(14.6)).toBe(15)
    expect(turned(-15)).toBe(-15)
    expect(turned(180)).toBe(180)
    expect(turned(-180)).toBe(180)
  })

  test("comes back round past a half turn", () => {
    expect(turned(190)).toBe(-170)
    expect(turned(-190)).toBe(170)
    expect(turned(360)).toBe(0)
    expect(turned(735)).toBe(15)
  })

  test("is never minus nothing", () => {
    expect(Object.is(turned(-0.2), 0)).toBe(true)
    expect(Object.is(turned(-360), 0)).toBe(true)
  })
})

describe("a box given a size", () => {
  const box: ImagePlacement = {
    x: 100,
    y: 80,
    width: 60,
    height: 40,
    rotation: 0,
    flipX: false,
    flipY: false,
  }
  /** Where the top left corner is, about the middle. */
  const corner = ({ x, y, width, height, rotation }: ImagePlacement) => {
    const cos = Math.cos(rotation)
    const sin = Math.sin(rotation)
    return {
      x: x - (width / 2) * cos + (height / 2) * sin,
      y: y - (width / 2) * sin - (height / 2) * cos,
    }
  }

  test("changes that side alone", () => {
    expect(resizedPlacement(box, { width: 100 })).toEqual({
      ...box,
      x: 120,
      width: 100,
    })
    expect(resizedPlacement(box, { height: 20 })).toEqual({
      ...box,
      y: 70,
      height: 20,
    })
  })

  test("keeps its top left corner, however far it is turned", () => {
    for (const rotation of [0, 0.4, Math.PI / 2, -2]) {
      const before = { ...box, rotation }
      const after = resizedPlacement(before, { width: 91, height: 13 })
      expect(corner(after).x).toBeCloseTo(corner(before).x, 9)
      expect(corner(after).y).toBeCloseTo(corner(before).y, 9)
    }
  })
})

describe("a selection tool's cursor", () => {
  const drawn = (cursor: string) => decodeURIComponent(cursor)

  test("carries a badge for every mode but replacing", () => {
    const replace = drawn(selectionCursor("rectSelect", "replace"))
    const seen = new Set([replace])
    for (const mode of ["add", "subtract", "intersect"] as const) {
      const cursor = drawn(selectionCursor("rectSelect", mode))
      expect(cursor.length).toBeGreaterThan(replace.length)
      seen.add(cursor)
    }
    expect(seen.size).toBe(4)
  })

  test("falls back to a cross where a drawn one will not load", () => {
    expect(selectionCursor("lasso", "add")).toEndWith(", crosshair")
  })
})
