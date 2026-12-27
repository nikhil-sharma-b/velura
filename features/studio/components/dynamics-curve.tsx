"use client"

import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"

import type { Curve, CurvePoint } from "@/engine/brush/curve"
import { addPoint, curvePath, movePoint, removePoint } from "@/lib/curve-points"

/** The grid, in the units the picture is drawn in, and the room round it. */
const GRID = { width: 280, height: 124 }
const ROOM = { x: 6, y: 8 }
const BOX = {
  width: GRID.width + 2 * ROOM.x,
  height: GRID.height + 2 * ROOM.y,
}

/** One press of an arrow key, and one with Shift. */
const NUDGE = 0.01
const LEAP = 0.1
const ARROWS: Record<string, readonly [x: number, y: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
}

const percent = (value: number) => `${Math.round(value * 100)}%`

/**
 * How an input is shaped before it reaches a parameter. A point is dragged, or
 * focused and moved with the arrow keys; a press on the line adds one, and
 * Delete takes the focused one away. Shares the engine's own curve, so the
 * line drawn is the one evaluated per dab.
 */
export function DynamicsCurve({
  label,
  low,
  high,
  value,
  onChange,
}: {
  label: string
  /** What the input's two ends are called, under the grid. */
  low: ReactNode
  high: ReactNode
  value: Curve
  onChange(curve: CurvePoint[]): void
}) {
  const svg = useRef<SVGSVGElement>(null)
  /** The drag under way, with the curve as it left it: ahead of `value`. */
  const drag = useRef<{ index: number; points: Curve } | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  /** A point just added, to focus once it is there. */
  const added = useRef<number | null>(null)
  useEffect(() => {
    if (added.current === null) return
    svg.current
      ?.querySelector<SVGElement>(`[data-point="${added.current}"]`)
      ?.focus()
    added.current = null
  }, [value])

  function toUnit(event: PointerEvent): CurvePoint {
    const box = svg.current!.getBoundingClientRect()
    return {
      x:
        (((event.clientX - box.left) / box.width) * BOX.width - ROOM.x) /
        GRID.width,
      y:
        1 -
        (((event.clientY - box.top) / box.height) * BOX.height - ROOM.y) /
          GRID.height,
    }
  }

  function startDrag(event: PointerEvent, index: number, points: Curve) {
    drag.current = { index, points }
    svg.current?.setPointerCapture(event.pointerId)
  }

  function onLinePress(event: PointerEvent) {
    if (event.button !== 0) return
    const next = addPoint(value, toUnit(event).x)
    if (!next) return
    added.current = next.index
    startDrag(event, next.index, next.points)
    onChange(next.points)
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag.current) return
    const { index, points } = drag.current
    const next = movePoint(points, index, toUnit(event))
    drag.current.points = next
    onChange(next)
  }

  function onPointKey(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const way = ARROWS[event.key]
    const removes = event.key === "Delete" || event.key === "Backspace"
    if (!way && !removes) return
    // The studio has uses of its own for all of these keys.
    event.preventDefault()
    if (way) {
      const step = event.shiftKey ? LEAP : NUDGE
      const { x, y } = value[index]
      onChange(
        movePoint(value, index, { x: x + way[0] * step, y: y + way[1] * step })
      )
      return
    }
    const left = removePoint(value, index)
    if (left) onChange(left)
  }

  const reading = focused === null ? undefined : value[focused]
  return (
    <div className="space-y-2">
      <svg
        ref={svg}
        role="group"
        aria-label={label}
        viewBox={`0 0 ${BOX.width} ${BOX.height}`}
        className="block w-full touch-none overflow-visible"
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <g transform={`translate(${ROOM.x} ${ROOM.y})`} fill="none">
          <g className="stroke-hairline">
            <rect width={GRID.width} height={GRID.height} />
            {[1, 2, 3].map((line) => (
              <path
                key={line}
                d={`M ${(line * GRID.width) / 4} 0 V ${GRID.height} M 0 ${(line * GRID.height) / 4} H ${GRID.width}`}
              />
            ))}
          </g>
          {/* The input as it comes, to see the curve against. */}
          <path
            d={`M 0 ${GRID.height} L ${GRID.width} 0`}
            strokeDasharray="3 3"
            className="stroke-ink-3"
          />
          <path
            d={curvePath(value, GRID.width, GRID.height)}
            strokeWidth={1.5}
            className="stroke-ink"
          />
          {/* The same line, as wide as a hand needs it. */}
          <path
            data-testid="curve-line"
            d={curvePath(value, GRID.width, GRID.height)}
            strokeWidth={20}
            stroke="transparent"
            className="cursor-copy"
            onPointerDown={onLinePress}
            // Or the press would take the focus off the point it adds.
            onMouseDown={(event) => event.preventDefault()}
          />
          {value.map((point, index) => (
            <g
              key={index}
              data-point={index}
              role="slider"
              tabIndex={0}
              aria-label={`Point ${index + 1}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(point.y * 100)}
              aria-valuetext={`${percent(point.x)} → ${percent(point.y)}`}
              transform={`translate(${point.x * GRID.width} ${(1 - point.y) * GRID.height})`}
              className="group/point cursor-grab outline-none active:cursor-grabbing"
              onFocus={() => setFocused(index)}
              onBlur={() => setFocused(null)}
              onKeyDown={(event) => onPointKey(event, index)}
              onPointerDown={(event) => {
                if (event.button === 0) startDrag(event, index, value)
              }}
            >
              <circle r={12} fill="transparent" />
              <circle
                r={8.5}
                strokeWidth={2}
                className="stroke-none group-focus-visible/point:stroke-focus-ring"
              />
              <circle
                r={4.5}
                strokeWidth={1.5}
                className="fill-paper-raised stroke-ink group-focus/point:fill-ink group-focus-visible/point:fill-paper-raised"
              />
            </g>
          ))}
        </g>
      </svg>
      <div className="grid grid-cols-[1fr_auto_1fr] pb-3 text-meta text-ink-2">
        <span className="flex items-center gap-1.5">{low}</span>
        <span className="text-ink tabular-nums">
          {reading &&
            `Point ${focused! + 1} · ${percent(reading.x)} → ${percent(reading.y)}`}
        </span>
        <span className="text-right">{high}</span>
      </div>
    </div>
  )
}

/** A curve at a glance, on a mapping that is folded away. */
export function CurveThumb({ curve }: { curve: Curve }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 20"
      fill="none"
      className="h-5 w-10 shrink-0"
    >
      <rect
        x={0.5}
        y={0.5}
        width={39}
        height={19}
        rx={3}
        className="stroke-hairline"
      />
      <path
        d={curvePath(curve, 32, 12)}
        transform="translate(4 4)"
        className="stroke-ink"
      />
    </svg>
  )
}
