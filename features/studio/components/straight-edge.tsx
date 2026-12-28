"use client"

import { useRef, useState } from "react"

import {
  type Engine,
  type EngineSnapshot,
  STRAIGHT_EDGE,
  type StraightEdge,
} from "@/engine"

import { writeNumber } from "../lib/number-text"
import { degreesOf } from "../lib/placement-readout"
import { CanvasPill } from "./canvas-pill"
import { useDocumentToCss } from "./image-transform"

const { length: LENGTH, thickness: THICKNESS } = STRAIGHT_EDGE
/** Shift turns the edge in steps of this many radians. */
const TURN_STEP = Math.PI / 12
/** From an end of the ruler to the middle of the circle that turns it. */
const TURN_INSET = 20
/** How far in from each end its marks begin, and how far apart they are. */
const MARKS_INSET = 40
const MARK_GAP = 10
/** Every fifth mark is a long one, from the second on. */
const MARKS = Array.from(
  { length: (LENGTH - 2 * MARKS_INSET) / MARK_GAP + 1 },
  (_, n) =>
    `M${MARKS_INSET + n * MARK_GAP + 0.5},${THICKNESS}v${n % 5 === 1 ? -10 : -5}`
).join("")

type Point = { x: number; y: number }
type Drag = { kind: "move" | "turn"; grab: Point; from: StraightEdge }

/**
 * The straight-edge (17): a paper ruler on the canvas, and a stroke that
 * starts near it is held to its side. Drag it to move it, and either end's
 * circle to turn it about the middle of its ruled side; Shift turns it in
 * fifteen-degree steps. It keeps its size whatever the zoom. The engine holds
 * it; this only draws and drags.
 */
export function StraightEdgeOverlay({
  engine,
  snapshot,
  canvas,
}: {
  engine: Engine
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const [dragged, setDraggedState] = useState<StraightEdge | null>(null)
  // Read on pointer-up, which may come before a render has caught up.
  const draggedRef = useRef<StraightEdge | null>(null)
  const setDragged = (next: StraightEdge | null) => {
    draggedRef.current = next
    setDraggedState(next)
  }
  const dragRef = useRef<Drag | null>(null)
  const edge = dragged ?? snapshot.straightEdge
  if (!edge) return null

  const local = (event: { clientX: number; clientY: number }): Point => {
    const bounds = canvas?.getBoundingClientRect()
    return {
      x: event.clientX - (bounds?.left ?? 0),
      y: event.clientY - (bounds?.top ?? 0),
    }
  }

  const middle = toCss(edge)
  /** A step on the screen for one on the paper, whatever the view's turn. */
  const step = (dx: number, dy: number): Point => {
    const to = toCss({ x: edge.x + dx, y: edge.y + dy })
    const length = Math.hypot(to.x - middle.x, to.y - middle.y) || 1
    return { x: (to.x - middle.x) / length, y: (to.y - middle.y) / length }
  }
  const along = step(Math.cos(edge.angle), Math.sin(edge.angle))
  const out = step(-Math.sin(edge.angle), Math.cos(edge.angle))
  const square = Math.abs(along.x * along.y) < 1e-6
  const whole = (at: number) => (square ? Math.round(at) : at)
  // Its outline is drawn half a pixel in, so the ruled side is there too.
  const side = THICKNESS + 0.5
  const corner = {
    x: whole(middle.x - (along.x * LENGTH) / 2 - out.x * side),
    y: whole(middle.y - (along.y * LENGTH) / 2 - out.y * side),
  }
  /** From the ruler, its ruled side at the bottom, to the screen. */
  const onScreen = (x: number, y: number): Point => ({
    x: corner.x + along.x * x + out.x * y,
    y: corner.y + along.y * x + out.y * y,
  })
  const beyondEnd = onScreen(LENGTH + 1.7, -2.5)

  const begin = (event: React.PointerEvent, kind: Drag["kind"]) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture?.(event.pointerId)
    dragRef.current = { kind, grab: toDoc(local(event)), from: edge }
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const { from, grab } = drag
    const at = toDoc(local(event))
    if (drag.kind === "move")
      setDragged({
        ...from,
        x: from.x + at.x - grab.x,
        y: from.y + at.y - grab.y,
      })
    else {
      const bearing = (point: Point) =>
        Math.atan2(point.y - from.y, point.x - from.x)
      const turned = from.angle + bearing(at) - bearing(grab)
      // Within one turn: a bearing jumps by a whole one behind the middle.
      const angle = Math.atan2(Math.sin(turned), Math.cos(turned))
      setDragged({
        ...from,
        angle: event.shiftKey
          ? Math.round(angle / TURN_STEP) * TURN_STEP
          : angle,
      })
    }
  }

  const onPointerUp = (event: React.PointerEvent) => {
    if (!dragRef.current) return
    dragRef.current = null
    ;(event.target as Element).releasePointerCapture?.(event.pointerId)
    const placed = draggedRef.current
    if (!placed) return
    // Held until the engine has published it, so the edge never jumps back.
    void engine
      .dispatch({ type: "setStraightEdge", edge: placed })
      .finally(() => setDragged(null))
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      data-testid="straight-edge"
      data-angle={edge.angle}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragRef.current = null
        setDragged(null)
      }}
    >
      <svg className="absolute inset-0 size-full">
        <g
          transform={`matrix(${along.x} ${along.y} ${out.x} ${out.y} ${corner.x} ${corner.y})`}
        >
          <rect
            x={0.5}
            y={0.5}
            width={LENGTH - 1}
            height={THICKNESS}
            rx={8}
            className="pointer-events-auto cursor-move touch-none fill-paper-raised/88 stroke-hairline"
            aria-label="Move the straight-edge"
            data-testid="straight-edge-move"
            onPointerDown={(event) => begin(event, "move")}
          />
          <path d={MARKS} className="stroke-ink-3" />
          {[-6, 0, 6].map((x) => (
            <circle
              key={x}
              cx={LENGTH / 2 + x}
              cy={14}
              r={1.5}
              className="fill-ink-2"
            />
          ))}
          {(["start", "end"] as const).map((end) => (
            <g
              key={end}
              transform={`translate(${end === "start" ? TURN_INSET : LENGTH - TURN_INSET} ${THICKNESS / 2})`}
              className="pointer-events-auto cursor-grab touch-none"
              aria-label="Turn the straight-edge"
              data-testid={`straight-edge-turn-${end}`}
              onPointerDown={(event) => begin(event, "turn")}
            >
              {/* Easier to take hold of than to see. */}
              <circle r={TURN_INSET} className="fill-transparent" />
              <circle
                r={7}
                strokeWidth={1.25}
                className="fill-paper-raised stroke-ink"
              />
            </g>
          ))}
        </g>
      </svg>
      {/* Off the ruler's end, on the side of that corner it points to. */}
      <CanvasPill
        data-testid="straight-edge-angle"
        className="proportional-nums"
        style={{
          left: beyondEnd.x,
          top: beyondEnd.y,
          translate: `${(along.x - 1) * 50}% ${(along.y - 1) * 50}%`,
        }}
      >
        {/* Up from level, as a ruler is read, where the engine turns down. */}
        {writeNumber(degreesOf(-edge.angle), 0)}°
      </CanvasPill>
    </div>
  )
}
