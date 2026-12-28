import { describe, expect, test } from "bun:test"

import { DEFAULT_SHAPE_STYLE, type EngineSnapshot } from "../../engine"
import {
  draggedSize,
  steppedSize,
  toolOpacity,
  toolSize,
} from "../../features/studio/lib/tool-settings"

const TIP = { min: 1, max: 400, step: 1 }

describe("a press of a size key", () => {
  test("multiplies, but never by less than a pixel", () => {
    expect(steppedSize({ ...TIP, value: 200 }, 1)).toBeCloseTo(230)
    expect(steppedSize({ ...TIP, value: 2 }, 1)).toBe(3)
    expect(steppedSize({ ...TIP, value: 2 }, -1)).toBe(1)
  })

  test("stops at the bounds", () => {
    expect(steppedSize({ ...TIP, value: 1 }, -1)).toBeUndefined()
    expect(steppedSize({ ...TIP, value: 400 }, 1)).toBeUndefined()
    expect(steppedSize({ ...TIP, value: 380 }, 1)).toBe(400)
  })

  test("never turns back a size already past them", () => {
    // An object can be outlined wider than the slider goes.
    expect(steppedSize({ min: 1, max: 64, step: 1, value: 90 }, 1)).toBe(
      undefined
    )
  })
})

describe("a drag along the brush dot", () => {
  test("grows to the right and shrinks to the left, by whole pixels", () => {
    const from = { ...TIP, value: 32 }
    expect(draggedSize(from, 40)).toBe(64)
    expect(draggedSize(from, -40)).toBe(16)
  })

  test("goes from the finest tip to the broadest in one reach", () => {
    expect(draggedSize({ ...TIP, value: 1 }, 350)).toBe(400)
    expect(draggedSize({ ...TIP, value: 400 }, -350)).toBe(1)
  })
})

test("the size and opacity of selected objects are mixed where they differ", () => {
  const hand = (mixed: (keyof typeof DEFAULT_SHAPE_STYLE)[]) =>
    ({
      tool: "objectSelect",
      shapeStyle: DEFAULT_SHAPE_STYLE,
      selectionStyle: { ...DEFAULT_SHAPE_STYLE, stroke: true, mixed },
    }) as unknown as EngineSnapshot
  expect(toolSize(hand(["strokeWidth"])).mixed).toBe(true)
  expect(toolOpacity(hand(["strokeWidth"])).mixed).toBe(false)
  expect(toolSize(hand(["opacity"])).mixed).toBe(false)
  expect(toolOpacity(hand(["opacity"])).mixed).toBe(true)
})
