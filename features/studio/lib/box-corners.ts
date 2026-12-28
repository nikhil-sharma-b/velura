type Point = { x: number; y: number }

/** One pixel's step from one point towards another, or none if they meet. */
export function unit(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
}

/** The corners of a box in the document, from the top left round to the left. */
export const boxCorners = ({
  x,
  y,
  width,
  height,
}: {
  x: number
  y: number
  width: number
  height: number
}): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
]

/**
 * A box's corners on the screen, moved `by` px out from it on every side. One
 * that is square with the screen is put on whole pixels first, or its lines
 * would blur over two.
 */
export function grownCorners(corners: readonly Point[], by: number): Point[] {
  const across = unit(corners[0], corners[1])
  const down = unit(corners[0], corners[3])
  const square = Math.abs(across.x * across.y) < 1e-6
  return corners.map((corner, index) => {
    const right = index === 1 || index === 2 ? by : -by
    const below = index > 1 ? by : -by
    return {
      x:
        (square ? Math.round(corner.x) : corner.x) +
        across.x * right +
        down.x * below,
      y:
        (square ? Math.round(corner.y) : corner.y) +
        across.y * right +
        down.y * below,
    }
  })
}

/** Corners as an SVG polygon takes them. */
export const svgPoints = (corners: readonly Point[]) =>
  corners.map(({ x, y }) => `${x},${y}`).join(" ")
