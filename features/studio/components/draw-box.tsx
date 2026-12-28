"use client"

import { useEffect, useRef } from "react"

import type { Engine, EngineSnapshot } from "@/engine"

import { boxCorners, grownCorners, svgPoints } from "../lib/box-corners"
import { CanvasPill } from "./canvas-pill"
import { useDocumentToCss } from "./image-transform"

/**
 * The box a rectangle or an ellipse is dragged out in, dashed round the shape
 * as it will be, and beside the pointer how large it is in document pixels.
 *
 * It is moved with each frame of the drag, and not through React.
 */
export function DrawBox({
  engine,
  snapshot,
  canvas,
}: {
  engine: Pick<Engine, "observeDrawBox">
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const { stroke, strokeWidth } = snapshot.shapeStyle
  const outline = useRef<SVGPolygonElement>(null)
  const pill = useRef<HTMLOutputElement>(null)

  useEffect(
    () =>
      engine.observeDrawBox((drawn) => {
        const size = pill.current
        if (!size || !outline.current) return
        size.hidden = !drawn
        if (!drawn) return outline.current.setAttribute("points", "")
        const { width, height } = drawn.box
        const corners = boxCorners(drawn.box).map(toCss)
        // Clear of the shape's outline, which lies half outside its box.
        const [from, to] = corners
        const over =
          stroke && width > 0
            ? (strokeWidth * Math.hypot(to.x - from.x, to.y - from.y)) /
              width /
              2
            : 0
        outline.current.setAttribute(
          "points",
          svgPoints(grownCorners(corners, over + 0.5))
        )
        const at = toCss(drawn.at)
        size.textContent = `${Math.round(width)} × ${Math.round(height)}`
        size.style.left = `${at.x + 6.5}px`
        size.style.top = `${at.y + 12}px`
      }),
    [engine, stroke, strokeWidth, toCss]
  )

  return (
    <>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
      >
        <polygon
          ref={outline}
          data-testid="draw-box"
          strokeDasharray="3 3"
          className="fill-none stroke-ink/50"
        />
      </svg>
      <CanvasPill
        ref={pill}
        hidden
        data-testid="draw-size"
        className="-translate-x-1/2 [[hidden]]:hidden"
      />
    </>
  )
}
