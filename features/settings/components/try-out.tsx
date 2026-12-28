"use client"

import { type PointerEvent, useState } from "react"

import type { Curve } from "@/engine/brush/curve"

import {
  SAMPLE_STROKE,
  strokePath,
  type TryOutPoint,
} from "../lib/try-out-stroke"

/** A mouse says nothing of pressure, and is taken to press half as hard. */
const MOUSE_PRESSURE = 0.5

/**
 * A box to feel the pressure curve in, kept apart from the painting. What is
 * drawn there follows the curve as it changes. It starts with a stroke of its
 * own, which goes as soon as the artist makes one.
 */
export function TryOut({ curve }: { curve: Curve }) {
  const [strokes, setStrokes] = useState<readonly (readonly TryOutPoint[])[]>([
    SAMPLE_STROKE,
  ])
  const [drawing, setDrawing] = useState(false)

  function pointsOf(event: PointerEvent<SVGSVGElement>): TryOutPoint[] {
    const box = event.currentTarget.getBoundingClientRect()
    const moves = event.nativeEvent.getCoalescedEvents?.() ?? []
    return (moves.length > 0 ? moves : [event.nativeEvent]).map((move) => ({
      x: move.clientX - box.left,
      y: move.clientY - box.top,
      pressure: move.pressure || MOUSE_PRESSURE,
    }))
  }

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <div className="h-35 overflow-hidden rounded-lg border border-hairline bg-paper">
        <svg
          role="img"
          aria-label="Draw here to feel the pressure"
          className="size-full cursor-crosshair touch-none fill-ink"
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            const first = pointsOf(event)
            setDrawing(true)
            setStrokes((drawn) => [
              ...drawn.filter((stroke) => stroke !== SAMPLE_STROKE),
              first,
            ])
          }}
          onPointerMove={(event) => {
            if (!drawing) return
            const more = pointsOf(event)
            setStrokes((drawn) => [
              ...drawn.slice(0, -1),
              [...drawn[drawn.length - 1], ...more],
            ])
          }}
          onPointerUp={() => setDrawing(false)}
          onPointerCancel={() => setDrawing(false)}
        >
          {strokes.map((stroke, index) => (
            <path key={index} d={strokePath(stroke, curve)} />
          ))}
        </svg>
      </div>
      <div className="flex justify-between text-meta text-ink-2">
        Draw here to feel it
        <button
          type="button"
          disabled={strokes.length === 0}
          onClick={() => setStrokes([])}
          className="-mx-1.5 -my-1 rounded-sm px-1.5 py-1 text-ink transition-colors duration-tooltip not-disabled:hover:bg-ink/6 not-disabled:active:bg-ink/10 disabled:cursor-default disabled:text-ink-3"
        >
          Clear
        </button>
      </div>
    </div>
  )
}
