import type { Curve } from "@/engine/brush/curve"
import { shapePressure } from "@/engine/input/pressure-curve"

/** Where the pen was, in the box's pixels, and how hard it pressed: 0 to 1. */
export type TryOutPoint = Readonly<{ x: number; y: number; pressure: number }>

/** How wide a stroke is at a full press. */
const FULL_WIDTH = 30
/** However lightly it is drawn, a stroke can be seen. */
const HAIRLINE = 0.5

const fixed = (value: number) => Math.round(value * 100) / 100

/**
 * A stroke as an SVG path to fill: a disc at every point, as wide as the curve
 * makes its pressure, and what lies between each and the next. Every part goes
 * round the same way, so that where they overlap nothing is cut out.
 */
export function strokePath(points: readonly TryOutPoint[], curve: Curve) {
  const radii = points.map(({ pressure }) =>
    Math.max(HAIRLINE / 2, (shapePressure(curve, pressure) * FULL_WIDTH) / 2)
  )
  let path = ""
  points.forEach(({ x, y }, i) => {
    const r = radii[i]
    path += `M${fixed(x - r)} ${fixed(y)}a${fixed(r)} ${fixed(r)} 0 1 0 ${fixed(2 * r)} 0a${fixed(r)} ${fixed(r)} 0 1 0 ${fixed(-2 * r)} 0Z`
    if (i === 0) return
    const from = points[i - 1]
    const length = Math.hypot(x - from.x, y - from.y)
    if (length === 0) return
    const across = { x: (y - from.y) / length, y: (from.x - x) / length }
    const side = (at: TryOutPoint, radius: number) =>
      `${fixed(at.x + across.x * radius)} ${fixed(at.y + across.y * radius)}`
    path += `M${side(from, -radii[i - 1])}L${side(points[i], -r)}L${side(points[i], r)}L${side(from, radii[i - 1])}Z`
  })
  return path
}

const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a +
  3 * (1 - t) ** 2 * t * b +
  3 * (1 - t) * t ** 2 * c +
  t ** 3 * d

/**
 * The stroke the box starts with (38m): pressed harder toward the middle, to
 * half of what the pen can say.
 */
export const SAMPLE_STROKE: readonly TryOutPoint[] = Array.from(
  { length: 97 },
  (_, i) => {
    const t = i / 96
    return {
      x: 19 + cubic(0, 40, 82, 183, t),
      y: 55 + cubic(28, -8, 73, 0, t),
      pressure: 2 * t * (1 - t),
    }
  }
)
