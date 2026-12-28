"use client"

import { useEffect, useRef } from "react"

import {
  type Engine,
  type EngineSnapshot,
  LASSO_CLOSE_REACH,
  type LassoPath as Path,
} from "@/engine"

import { SELECTION_INK, SELECTION_PAPER } from "../lib/tool-cursor"
import { type Point, usePointerAt } from "../lib/use-pointer-at"
import { useDocumentToCss } from "./image-transform"

/** A 6 px square about a point, its 1 px line inside its edge. */
const square = ({ x, y }: Point) =>
  `M${Math.round(x) - 2.5},${Math.round(y) - 2.5}h5v5h-5z`

const line = (points: readonly Point[]) =>
  points.length > 1 ? `M${points.map(({ x, y }) => `${x},${y}`).join("L")}` : ""

/**
 * A lasso while it is drawn: its open path as the selection's outline is
 * drawn, a fine dash along what will close it, and the points a polygon has
 * been given. The first of those is ringed while a click would close on it.
 *
 * It is drawn straight into the SVG with each frame of the drag, and between a
 * polygon's clicks as the pointer moves, rather than through React.
 */
export function LassoPath({
  engine,
  snapshot,
  canvas,
}: {
  engine: Pick<Engine, "observeLasso">
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const at = usePointerAt(canvas)
  const paper = useRef<SVGPathElement>(null)
  const ink = useRef<SVGPathElement>(null)
  const closing = useRef<SVGPathElement>(null)
  const corners = useRef<SVGPathElement>(null)
  const start = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!canvas) return
    let path: Path | null = null

    const pointer = (): Point | null => {
      if (!at.current) return null
      const bounds = canvas.getBoundingClientRect()
      return { x: at.current.x - bounds.left, y: at.current.y - bounds.top }
    }

    const draw = () => {
      const points = path?.points.map(toCss) ?? []
      const first = points.at(0)
      const last = points.at(-1)
      const polygon = path?.shape === "polygon"
      const hand = polygon && !path?.placing ? pointer() : null
      const closes =
        !!first &&
        !!hand &&
        points.length > 2 &&
        Math.hypot(hand.x - first.x, hand.y - first.y) <= LASSO_CLOSE_REACH

      const outline = line(points)
      paper.current?.setAttribute("d", outline)
      ink.current?.setAttribute("d", outline)
      // The lasso closes back to its start; a polygon's next side goes to the
      // pointer, and where a click closes it, to the first point.
      const end = polygon ? (closes ? first : hand) : first
      const side = !last || !end ? [] : polygon ? [last, end] : [end, last]
      closing.current?.setAttribute("d", line(side))
      corners.current?.setAttribute(
        "d",
        polygon
          ? points
              .slice(closes ? 1 : 0)
              .map(square)
              .join("")
          : ""
      )
      const mark = start.current
      if (!mark) return
      mark.style.display = first && (!polygon || closes) ? "" : "none"
      if (!first) return
      mark.setAttribute("cx", `${Math.round(first.x)}`)
      mark.setAttribute("cy", `${Math.round(first.y)}`)
      mark.setAttribute("r", closes ? "5" : "2.5")
      mark.setAttribute("stroke-width", closes ? "2" : "1")
      mark.setAttribute("stroke", closes ? "var(--vermilion)" : SELECTION_INK)
      mark.toggleAttribute("data-closes", closes)
    }

    const follow = () => {
      if (path?.shape === "polygon") draw()
    }
    canvas.addEventListener("pointermove", follow)
    canvas.addEventListener("pointerleave", follow)
    const stop = engine.observeLasso((next) => {
      path = next
      draw()
    })
    return () => {
      stop()
      canvas.removeEventListener("pointermove", follow)
      canvas.removeEventListener("pointerleave", follow)
    }
  }, [engine, canvas, at, toCss])

  return (
    <svg
      aria-hidden
      data-testid="lasso-path"
      fill="none"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <path ref={paper} stroke={SELECTION_PAPER} />
      <path ref={ink} stroke={SELECTION_INK} strokeDasharray="4 4" />
      <path
        ref={closing}
        stroke={SELECTION_INK}
        strokeOpacity={0.6}
        strokeDasharray="2 4"
      />
      <path ref={corners} fill={SELECTION_PAPER} stroke={SELECTION_INK} />
      <circle ref={start} fill={SELECTION_PAPER} style={{ display: "none" }} />
    </svg>
  )
}
