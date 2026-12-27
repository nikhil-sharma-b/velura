import {
  clamp01,
  type Curve,
  type CurvePoint,
  curveSegment,
  sampleCurve,
} from "@/engine/brush/curve"

/** How near two points of a curve may be: the engine needs them in order. */
const GAP = 0.02

/** Three places: a thousandth is finer than any control here can set. */
const round = (value: number) => Math.round(value * 1000) / 1000

/**
 * A curve with a point added on the line at `x`, and which one it is; null
 * where there is no room for one between the points already there.
 */
export function addPoint(
  points: Curve,
  x: number
): { points: CurvePoint[]; index: number } | null {
  const index = points.findIndex((point) => point.x > x)
  if (index < 1) return null
  if (x < points[index - 1].x + GAP || x > points[index].x - GAP) return null
  const point = { x: round(x), y: round(sampleCurve(points, x)) }
  return {
    points: [...points.slice(0, index), point, ...points.slice(index)],
    index,
  }
}

const isEnd = (points: Curve, index: number) =>
  index === 0 || index === points.length - 1

/**
 * A curve with one point taken to `to`, or as near as it may go: between its
 * neighbours, or for an end and where those leave no room, up and down only.
 */
export function movePoint(
  points: Curve,
  index: number,
  to: CurvePoint
): CurvePoint[] {
  let { x } = points[index]
  if (!isEnd(points, index)) {
    const least = points[index - 1].x + GAP
    const most = points[index + 1].x - GAP
    // An imported curve may have its points nearer than this to begin with.
    if (least <= most) x = Math.min(most, Math.max(least, to.x))
  }
  const moved = { x: round(x), y: round(clamp01(to.y)) }
  return points.map((point, at) => (at === index ? moved : point))
}

/** A curve without one of its points; null for an end, which has to stay. */
export function removePoint(points: Curve, index: number): CurvePoint[] | null {
  if (isEnd(points, index)) return null
  return points.filter((_, at) => at !== index)
}

/**
 * The curve as an SVG path in a box of this size, high output at the top. Its
 * segments are the engine's, so the line drawn is the line a brush follows.
 */
export function curvePath(points: Curve, width: number, height: number) {
  if (points.length < 2) return ""
  const at = ({ x, y }: CurvePoint) => `${x * width} ${(1 - y) * height}`
  let path = `M ${at(points[0])}`
  for (let i = 0; i < points.length - 1; i++) {
    const { c1, c2, p2 } = curveSegment(points, i)
    path += ` C ${at(c1)}, ${at(c2)}, ${at(p2)}`
  }
  return path
}
