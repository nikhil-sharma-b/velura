import { describe, expect, test } from "bun:test"

import {
  BUILTIN_VECTOR_BRUSHES,
  type VectorBrush,
} from "../../engine/brush/vector-brush"
import { covers } from "../../engine/geom/tessellate"
import { previewVectorStroke } from "../../features/studio/lib/vector-brush-preview"

const BOX = { width: 96, height: 24 }

const builtin = (name: string): VectorBrush =>
  BUILTIN_VECTOR_BRUSHES.find((brush) => brush.name === name)!

/** How much of the column at `x` the stroke covers, in px. */
function thickness(brush: VectorBrush, x: number): number {
  const { triangles: vertices } = previewVectorStroke(brush, BOX)
  const mesh = { vertices, rule: "nonzero", bounds: null } as const
  const step = 0.05
  let covered = 0
  for (let y = 0; y < BOX.height; y += step)
    if (covers(mesh, x, y)) covered += step
  return covered
}

describe("a vector brush's preview stroke", () => {
  test("is one width all along for a brush that ignores pressure", () => {
    // Both are where the path turns, so neither column is cut at a slant.
    const early = thickness(builtin("Solid"), 28)
    expect(early).toBeGreaterThan(4)
    expect(thickness(builtin("Solid"), 68)).toBeCloseTo(early, 0)
  })

  test("narrows to its ends for a brush that follows pressure", () => {
    const pressure = builtin("Pressure")
    const middle = thickness(pressure, 48)
    expect(middle).toBeGreaterThan(4)
    expect(thickness(pressure, 11)).toBeLessThan(middle / 2)
    expect(thickness(pressure, 85)).toBeLessThan(middle / 2)
  })

  test("shows every shipped brush, inside the box", () => {
    for (const brush of BUILTIN_VECTOR_BRUSHES) {
      const { triangles } = previewVectorStroke(brush, BOX)
      expect(triangles.length, brush.name).toBeGreaterThan(0)
      const xs = triangles.filter((_, i) => i % 2 === 0)
      const ys = triangles.filter((_, i) => i % 2 === 1)
      expect(Math.min(...xs), brush.name).toBeGreaterThanOrEqual(0)
      expect(Math.max(...xs), brush.name).toBeLessThanOrEqual(BOX.width)
      expect(Math.min(...ys), brush.name).toBeGreaterThanOrEqual(-0.01)
      expect(Math.max(...ys), brush.name).toBeLessThanOrEqual(BOX.height + 0.01)
    }
  })

  test("is paler for a pencil, which the paper bites, than for a pen", () => {
    expect(previewVectorStroke(builtin("Solid"), BOX).opacity).toBe(1)
    const pencil = previewVectorStroke(builtin("Pencil"), BOX).opacity
    expect(pencil).toBeGreaterThan(0.3)
    expect(pencil).toBeLessThan(0.8)
  })

  test("is the same stroke every time, however a brush varies along it", () => {
    const splotchy = builtin("Splotchy")
    expect(previewVectorStroke(splotchy, BOX)).toEqual(
      previewVectorStroke(splotchy, BOX)
    )
  })
})
