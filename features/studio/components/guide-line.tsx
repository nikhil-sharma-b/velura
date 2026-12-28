import type { ComponentProps } from "react"

type Point = Readonly<{ x: number; y: number }>

/**
 * A guide's line, or the one a drag has snapped to, between two points. One
 * that runs straight up or along is drawn on whole pixels, or it would blur
 * over one more than it is wide.
 */
export function GuideLine({
  ends: [from, to],
  strokeWidth = 1,
  ...props
}: Omit<ComponentProps<"line">, "strokeWidth"> & {
  ends: readonly [Point, Point]
  strokeWidth?: number
}) {
  const upright = Math.abs(from.x - to.x) < 1e-3
  const level = Math.abs(from.y - to.y) < 1e-3
  const middle = (strokeWidth % 2) / 2
  const x = (at: number) => (upright ? Math.round(at) + middle : at)
  const y = (at: number) => (level ? Math.round(at) + middle : at)
  return (
    <line
      x1={x(from.x)}
      y1={y(from.y)}
      x2={x(to.x)}
      y2={y(to.y)}
      strokeWidth={strokeWidth}
      className="stroke-vermilion"
      {...props}
    />
  )
}
