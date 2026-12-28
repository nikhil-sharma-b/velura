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

/** The grid's height, in the units the picture is drawn in. */
const HEIGHT = 124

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
 * A curve to be shaped by hand. A point is dragged, or focused and moved with
 * the arrow keys; a press on the line adds one, and Delete takes the focused
 * one away. Shares the engine's own curve, so the line drawn is the one
 * strokes follow.
 */
export function CurveEditor({
  label,
  width,
  room,
  diagonal = false,
  value,
  onChange,
  children,
}: {
  label: string
  /** The grid's width, in the same units, and the room round it. */
  width: number
  room: Readonly<{ x: number; y: number }>
  /** Draws the input as it comes too, to see the curve against. */
  diagonal?: boolean
  value: Curve
  onChange(curve: CurvePoint[]): void
  /** What goes under it, given what the focused point says, if one is. */
  children(reading: string | null): ReactNode
}) {
  const box = { width: width + 2 * room.x, height: HEIGHT + 2 * room.y }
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
    const at = svg.current!.getBoundingClientRect()
    return {
      x: (((event.clientX - at.left) / at.width) * box.width - room.x) / width,
      y:
        1 -
        (((event.clientY - at.top) / at.height) * box.height - room.y) / HEIGHT,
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
        viewBox={`0 0 ${box.width} ${box.height}`}
        className="block w-full touch-none overflow-visible"
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <g transform={`translate(${room.x} ${room.y})`} fill="none">
          <g className="stroke-hairline">
            <rect width={width} height={HEIGHT} />
            {[1, 2, 3].map((line) => (
              <path
                key={line}
                d={`M ${(line * width) / 4} 0 V ${HEIGHT} M 0 ${(line * HEIGHT) / 4} H ${width}`}
              />
            ))}
          </g>
          {diagonal && (
            <path
              d={`M 0 ${HEIGHT} L ${width} 0`}
              strokeDasharray="3 3"
              className="stroke-ink-3"
            />
          )}
          <path
            d={curvePath(value, width, HEIGHT)}
            strokeWidth={1.5}
            className="stroke-ink"
          />
          {/* The same line, as wide as a hand needs it. */}
          <path
            data-testid="curve-line"
            d={curvePath(value, width, HEIGHT)}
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
              transform={`translate(${point.x * width} ${(1 - point.y) * HEIGHT})`}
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
                r={8}
                strokeWidth={2}
                className="stroke-none group-focus-visible/point:stroke-focus-ring"
              />
              <circle
                r={4.25}
                strokeWidth={1.5}
                className="fill-paper-raised stroke-ink group-focus/point:fill-ink group-focus-visible/point:fill-paper-raised"
              />
            </g>
          ))}
        </g>
      </svg>
      {children(
        reading
          ? `Point ${focused! + 1} · ${percent(reading.x)} → ${percent(reading.y)}`
          : null
      )}
    </div>
  )
}
