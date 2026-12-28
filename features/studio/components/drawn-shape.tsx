"use client"

import { type ReactNode, type Ref, useEffect, useRef } from "react"

import { type Engine, type EngineSnapshot, PATH_CLOSE_REACH } from "@/engine"

import { boxCorners, grownCorners, svgPoints } from "../lib/box-corners"
import { CORNER, squareMark } from "../lib/canvas-marks"
import { writeNumber } from "../lib/number-text"
import { degreesOf } from "../lib/placement-readout"
import { overCanvas, type Point, usePointerAt } from "../lib/use-pointer-at"
import { CanvasPill } from "./canvas-pill"
import { useDocumentToCss } from "./image-transform"

type DrawnProps = {
  engine: Pick<Engine, "observeDrawnShape">
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}

/**
 * What the painting shows of a shape being drawn besides the shape: the box a
 * rectangle or an ellipse is dragged out in, the start of a line, the corners
 * of a polygon, and how large or how long it is beside the pointer.
 *
 * It is moved with each frame of the drag, and not through React.
 */
export function DrawnShape(props: DrawnProps) {
  const { tool } = props.snapshot
  if (tool === "rectangle" || tool === "ellipse") return <DrawBox {...props} />
  if (tool === "line") return <DrawnLine {...props} />
  if (tool === "polygon") return <PolygonCorners {...props} />
  return null
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {children}
    </svg>
  )
}

/** The pill below the pointer, its middle `right` of it and its top `below`. */
function placePill(
  pill: HTMLOutputElement,
  text: string,
  at: Point,
  [right, below]: readonly [right: number, below: number]
) {
  pill.textContent = text
  pill.style.left = `${at.x + right}px`
  pill.style.top = `${at.y + below}px`
}

function Pill({ ref }: { ref: Ref<HTMLOutputElement> }) {
  return (
    <CanvasPill
      ref={ref}
      hidden
      data-testid="draw-size"
      className="-translate-x-1/2 [[hidden]]:hidden"
    />
  )
}

/** The box, dashed round the shape as it will be, and its size. */
function DrawBox({ engine, snapshot, canvas }: DrawnProps) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const { stroke, strokeWidth } = snapshot.shapeStyle
  const outline = useRef<SVGPolygonElement>(null)
  const pill = useRef<HTMLOutputElement>(null)

  useEffect(
    () =>
      engine.observeDrawnShape((shape) => {
        const drawn = shape?.kind === "box" ? shape : null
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
        placePill(
          size,
          `${Math.round(width)} × ${Math.round(height)}`,
          toCss(drawn.at),
          [6.5, 12]
        )
      }),
    [engine, stroke, strokeWidth, toCss]
  )

  return (
    <>
      <Overlay>
        <polygon
          ref={outline}
          data-testid="draw-box"
          strokeDasharray="3 3"
          className="fill-none stroke-ink/50"
        />
      </Overlay>
      <Pill ref={pill} />
    </>
  )
}

/** Where a line starts, and how long it is and at what angle. */
function DrawnLine({ engine, snapshot, canvas }: DrawnProps) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const start = useRef<SVGPathElement>(null)
  const pill = useRef<HTMLOutputElement>(null)

  useEffect(
    () =>
      engine.observeDrawnShape((shape) => {
        const line = shape?.kind === "line" ? shape : null
        const reading = pill.current
        if (!reading) return
        reading.hidden = !line
        start.current?.setAttribute(
          "d",
          line ? squareMark(toCss(line.from), CORNER) : ""
        )
        if (!line) return
        const dx = line.to.x - line.from.x
        const dy = line.to.y - line.from.y
        // Up from level, as the straight-edge's is read.
        const angle = degreesOf(Math.atan2(-dy, dx))
        placePill(
          reading,
          `${Math.round(Math.hypot(dx, dy))} px · ${writeNumber(angle, 0)}°`,
          toCss(line.to),
          [20, 14]
        )
      }),
    [engine, toCss]
  )

  return (
    <>
      <Overlay>
        <path
          ref={start}
          data-testid="line-start"
          className="fill-paper-raised stroke-ink"
        />
      </Overlay>
      <Pill ref={pill} />
    </>
  )
}

const run = (points: readonly Point[]) =>
  points.length > 1 ? `M${points.map(({ x, y }) => `${x},${y}`).join("L")}` : ""

/**
 * The corners a polygon has been given, the last in ink, and a fine dash on to
 * the pointer. The first is ringed while a click would close the polygon on it.
 */
function PolygonCorners({ engine, snapshot, canvas }: DrawnProps) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const { zoom } = snapshot.view
  const outlined = snapshot.shapeStyle.stroke
  const at = usePointerAt(canvas)
  const sides = useRef<SVGPathElement>(null)
  const next = useRef<SVGPathElement>(null)
  const placed = useRef<SVGPathElement>(null)
  const current = useRef<SVGPathElement>(null)
  const closes = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!canvas) return
    let corners: readonly Point[] = []

    const draw = () => {
      const hand = overCanvas(canvas, at.current)
      const under = hand && toDoc(hand)
      const [first] = corners
      const closing =
        !!under &&
        corners.length > 2 &&
        Math.hypot(under.x - first.x, under.y - first.y) <=
          PATH_CLOSE_REACH / zoom
      const marks = corners.map(toCss)
      const last = marks.at(-1)
      const end = closing ? marks[0] : hand
      sides.current?.setAttribute("d", outlined ? "" : run(marks))
      next.current?.setAttribute("d", last && end ? run([last, end]) : "")
      placed.current?.setAttribute(
        "d",
        marks
          .slice(closing ? 1 : 0, -1)
          .map((mark) => squareMark(mark, CORNER))
          .join("")
      )
      current.current?.setAttribute("d", last ? squareMark(last, CORNER) : "")
      const ring = closes.current
      if (!ring) return
      ring.style.display = closing ? "" : "none"
      if (!closing) return
      ring.setAttribute("cx", `${Math.round(marks[0].x)}`)
      ring.setAttribute("cy", `${Math.round(marks[0].y)}`)
    }

    const stop = engine.observeDrawnShape((shape) => {
      corners = shape?.kind === "polygon" ? shape.corners : []
      draw()
    })
    canvas.addEventListener("pointermove", draw)
    canvas.addEventListener("pointerleave", draw)
    return () => {
      stop()
      canvas.removeEventListener("pointermove", draw)
      canvas.removeEventListener("pointerleave", draw)
    }
  }, [engine, canvas, at, outlined, toCss, toDoc, zoom])

  return (
    <Overlay>
      {/* With no outline to see them by, so that two corners are a side. */}
      <path
        ref={sides}
        data-testid="polygon-sides"
        className="fill-none stroke-ink"
      />
      <path
        ref={next}
        data-testid="polygon-next"
        strokeDasharray="2 4"
        className="fill-none stroke-ink/60"
      />
      <path
        ref={placed}
        data-testid="polygon-placed"
        className="fill-paper-raised stroke-ink"
      />
      <path
        ref={current}
        data-testid="polygon-current"
        className="fill-ink stroke-ink"
      />
      <circle
        ref={closes}
        r={5}
        strokeWidth={2}
        data-testid="polygon-closes"
        style={{ display: "none" }}
        className="fill-paper-raised stroke-vermilion"
      />
    </Overlay>
  )
}
