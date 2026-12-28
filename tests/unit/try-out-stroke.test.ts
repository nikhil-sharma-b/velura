import { describe, expect, test } from "bun:test"

import type { Curve } from "../../engine/brush/curve"
import {
  SAMPLE_STROKE,
  strokePath,
} from "../../features/settings/lib/try-out-stroke"

const straight: Curve = [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
]
const heavy: Curve = [
  { x: 0, y: 0 },
  { x: 0.5, y: 0.9 },
  { x: 1, y: 1 },
]

/** The radius of each disc in the path. */
const radii = (path: string) =>
  [...path.matchAll(/a([\d.]+) [\d.]+ 0 1 0 [\d.]+ 0a/g)].map(([, r]) =>
    Number(r)
  )

describe("a stroke in the box to try the pen in", () => {
  test("is as wide as the curve makes its pressure", () => {
    const points = [
      { x: 10, y: 10, pressure: 0.5 },
      { x: 40, y: 10, pressure: 1 },
    ]
    expect(radii(strokePath(points, straight))).toEqual([7.5, 15])
    const [mid, full] = radii(strokePath(points, heavy))
    expect(mid).toBeCloseTo(13.5, 1)
    expect(full).toBe(15)
  })

  test("can be seen however lightly it is drawn", () => {
    expect(
      radii(strokePath([{ x: 10, y: 10, pressure: 0 }], straight))
    ).toEqual([0.25])
  })

  test("a point drawn twice joins to nothing, and is no error", () => {
    const point = { x: 10, y: 10, pressure: 0.5 }
    const path = strokePath([point, point], straight)
    expect(path).not.toContain("NaN")
    expect(path).not.toContain("L")
  })

  test("the sample presses hardest halfway, to half of what the pen can say", () => {
    const pressures = SAMPLE_STROKE.map(({ pressure }) => pressure)
    expect(Math.max(...pressures)).toBe(0.5)
    expect(pressures.indexOf(0.5)).toBe((pressures.length - 1) / 2)
    expect([pressures[0], pressures.at(-1)]).toEqual([0, 0])
  })
})
