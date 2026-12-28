import { expect, test } from "bun:test"

import {
  boxCorners,
  grownCorners,
  svgPoints,
} from "../../features/studio/lib/box-corners"

const box = { x: 10.4, y: 20.4, width: 100, height: 50 }

test("a box square with the screen lands on whole pixels, then grows", () => {
  expect(grownCorners(boxCorners(box), 3.5)).toEqual([
    { x: 6.5, y: 16.5 },
    { x: 113.5, y: 16.5 },
    { x: 113.5, y: 73.5 },
    { x: 6.5, y: 73.5 },
  ])
})

test("a turned box grows along its own sides", () => {
  const half = Math.SQRT1_2
  const turned = boxCorners({ x: 0, y: 0, width: 10, height: 10 }).map(
    ({ x, y }) => ({ x: half * (x - y), y: half * (x + y) })
  )
  const [topLeft, topRight, bottomRight, bottomLeft] = grownCorners(turned, 1)
  // Its corners point up, right, down and left, each √2 further out.
  expect(topLeft.x).toBeCloseTo(0)
  expect(topLeft.y).toBeCloseTo(-Math.SQRT2)
  expect(topRight.x).toBeCloseTo(turned[1].x + Math.SQRT2)
  expect(bottomRight.y).toBeCloseTo(turned[2].y + Math.SQRT2)
  expect(bottomLeft.x).toBeCloseTo(turned[3].x - Math.SQRT2)
})

test("a box with no width yet still grows", () => {
  const line = grownCorners(boxCorners({ x: 5, y: 5, width: 0, height: 0 }), 1)
  for (const { x, y } of line) {
    expect(Number.isFinite(x)).toBe(true)
    expect(Number.isFinite(y)).toBe(true)
  }
})

test("corners are written as a polygon's points", () => {
  expect(
    svgPoints([
      { x: 1, y: 2 },
      { x: 3.5, y: 4 },
    ])
  ).toBe("1,2 3.5,4")
})
