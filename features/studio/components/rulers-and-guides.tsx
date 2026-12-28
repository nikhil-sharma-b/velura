"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import type { Engine, EngineSnapshot, GuideAxis } from "@/engine"
import { cn } from "@/lib/utils"

import { lineAcross, rulerTicks } from "../lib/ruler"
import { CanvasPill } from "./canvas-pill"
import { GuideLine } from "./guide-line"
import { useDocumentToCss } from "./image-transform"

/** How thick a ruler is, in CSS pixels. */
export const RULER_SIZE = 24
/** How long its marks are: one with a number, and one between two. */
const LONG_MARK = 10
const SHORT_MARK = 5
/** From a mark to its number. */
const LABEL_GAP = 3
/** How far either side of a guide a pointer still picks it up. */
const GUIDE_REACH = 4
/** How far up and to the right of the pointer the pill with a position is. */
const PILL_GAP = { right: 16, above: 32 }
const PILL_HEIGHT = 24
/** As much room as the longest position takes, before a window's side. */
const PILL_ROOM = 90
/** The line of a guide that is not down yet. */
const DASHES = "4 3"
const NOWHERE = [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
] as const

type Point = { x: number; y: number }

type Drag = {
  axis: GuideAxis
  /** The guide being moved; absent while one is dragged out of a ruler. */
  id?: string
  position: number
  /** Where the pointer is over the canvas, in CSS pixels. */
  at: Point
  /** Over a ruler, letting go takes the guide away (or never lays it down). */
  overRuler: boolean
}

const other = (axis: GuideAxis): GuideAxis => (axis === "x" ? "y" : "x")

/**
 * The rulers along the canvas's top and left edges, reading document pixels
 * under whatever pan, zoom and turn the view is at, and the guides (16): drag
 * one out of a ruler to lay it down, drag it to move it, drag it back onto a
 * ruler to take it away. Each is one step, so undo puts it back.
 */
export function RulersAndGuides({
  engine,
  snapshot,
  canvas,
  rulerLayer,
  rulersAway,
}: {
  engine: Engine
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
  /**
   * Where the rulers are drawn: a layer over the studio's controls, as they
   * are controls themselves, while the guides stay beneath them with the
   * canvas (07). A drag out of a ruler still reaches this component, as
   * React carries a portal's events up its own tree. None, and no rulers.
   */
  rulerLayer: HTMLElement | null
  /** That layer is out of sight, so the guides run on to the window's edges. */
  rulersAway: boolean
}) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const size = useCssSize(canvas)
  const [drag, setDrag] = useState<Drag | null>(null)
  /** The guide under the pointer, which a press would take hold of. */
  const [hovered, setHovered] = useState<string | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const update = (next: Drag | null) => {
    dragRef.current = next
    setDrag(next)
  }

  const local = (event: { clientX: number; clientY: number }): Point => {
    const bounds = canvas?.getBoundingClientRect()
    return {
      x: event.clientX - (bounds?.left ?? 0),
      y: event.clientY - (bounds?.top ?? 0),
    }
  }
  /** What the rulers take off the top and left, while they are in sight. */
  const inset = snapshot.rulersVisible && !rulersAway ? RULER_SIZE : 0
  const onRuler = (point: Point) => point.x < inset || point.y < inset

  // Which document axis each ruler reads: the one that changes faster along
  // it, so a view turned past forty-five degrees swaps what they measure.
  const origin = toDoc({ x: 0, y: 0 })
  const alongTop = toDoc({ x: 1, y: 0 })
  const topAxis: GuideAxis =
    Math.abs(alongTop.x - origin.x) >= Math.abs(alongTop.y - origin.y)
      ? "x"
      : "y"
  const leftAxis = other(topAxis)

  const begin = (event: React.PointerEvent, next: Drag) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture?.(event.pointerId)
    update(next)
  }

  /** Takes a new guide out of a ruler. */
  const fromRuler = (event: React.PointerEvent, axis: GuideAxis) => {
    const at = local(event)
    const position = Math.round(toDoc(at)[axis])
    begin(event, { axis, position, at, overRuler: true })
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const active = dragRef.current
    if (!active) return
    const point = local(event)
    const doc = toDoc(point)
    update({
      ...active,
      // Whole pixels, so a guide lands where paint and pictures do.
      position: Math.round(doc[active.axis]),
      at: point,
      overRuler: onRuler(point),
    })
  }

  const onPointerUp = (event: React.PointerEvent) => {
    const active = dragRef.current
    if (!active) return
    update(null)
    ;(event.target as Element).releasePointerCapture?.(event.pointerId)
    if (active.id === undefined) {
      if (!active.overRuler)
        void engine.dispatch({
          type: "addGuide",
          axis: active.axis,
          position: active.position,
        })
    } else if (active.overRuler)
      void engine.dispatch({ type: "removeGuide", id: active.id })
    else {
      const guide = snapshot.guides.find((g) => g.id === active.id)
      if (guide && guide.position !== active.position)
        void engine.dispatch({
          type: "moveGuide",
          id: active.id,
          position: active.position,
        })
    }
  }

  // Up to the rulers and no further, as they are not quite opaque.
  const view = {
    left: inset,
    top: inset,
    right: size.width,
    bottom: size.height,
  }
  /** Where a guide crosses the view, or null while it is out of it. */
  const endsOf = ({ axis, position }: { axis: GuideAxis; position: number }) =>
    axis === "x"
      ? lineAcross(
          toCss({ x: position, y: 0 }),
          toCss({ x: position, y: 1 }),
          view
        )
      : lineAcross(
          toCss({ x: 0, y: position }),
          toCss({ x: 1, y: position }),
          view
        )

  // Carried onto a ruler a guide is out of sight, as letting go takes it away.
  const dragged = drag && !drag.overRuler ? endsOf(drag) : null

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={(event) => {
        update(null)
        ;(event.target as Element).releasePointerCapture?.(event.pointerId)
      }}
    >
      <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
        {snapshot.guidesVisible &&
          snapshot.guides.map((guide) => {
            const held = guide.id === drag?.id
            const ends = held ? dragged : endsOf(guide)
            return (
              <g key={guide.id} data-guide>
                {ends && (
                  <GuideLine
                    ends={ends}
                    strokeWidth={hovered === guide.id && !drag ? 2 : 1}
                    strokeDasharray={held ? DASHES : undefined}
                    data-testid="guide"
                    data-axis={guide.axis}
                    data-position={held ? drag.position : guide.position}
                  />
                )}
                {/* There while the guide is out of view too: it is what has
                    hold of the pointer while the guide is dragged. */}
                <GuideLine
                  ends={ends ?? NOWHERE}
                  strokeWidth={GUIDE_REACH * 2}
                  className="stroke-transparent"
                  style={{
                    pointerEvents: "stroke",
                    cursor: guideCursor(guide.axis, toCss),
                    touchAction: "none",
                  }}
                  onPointerEnter={() => setHovered(guide.id)}
                  onPointerLeave={() => setHovered(null)}
                  onPointerDown={(event) =>
                    begin(event, {
                      axis: guide.axis,
                      id: guide.id,
                      position: guide.position,
                      at: local(event),
                      overRuler: false,
                    })
                  }
                />
              </g>
            )
          })}
        {dragged && drag?.id === undefined && (
          <GuideLine
            ends={dragged}
            strokeDasharray={DASHES}
            data-testid="guide-preview"
          />
        )}
      </svg>

      {drag && dragged && (
        <CanvasPill
          data-testid="guide-position"
          style={pillPlace(drag.at, size.width)}
        >
          {drag.axis} {drag.position}
        </CanvasPill>
      )}

      {rulerLayer &&
        snapshot.rulersVisible &&
        createPortal(
          <>
            <Ruler
              side="top"
              length={size.width}
              docAt={(s) => toDoc({ x: s, y: 0 })[topAxis]}
              onPointerDown={(event) => fromRuler(event, other(topAxis))}
            />
            <Ruler
              side="left"
              length={size.height}
              docAt={(s) => toDoc({ x: 0, y: s })[leftAxis]}
              onPointerDown={(event) => fromRuler(event, other(leftAxis))}
            />
            <div
              className="absolute top-0 left-0 border border-hairline bg-paper-raised"
              style={{ width: RULER_SIZE, height: RULER_SIZE }}
            />
          </>,
          rulerLayer
        )}
    </div>
  )
}

function Ruler({
  side,
  length,
  docAt,
  onPointerDown,
}: {
  side: "top" | "left"
  length: number
  docAt: (screen: number) => number
  onPointerDown: (event: React.PointerEvent) => void
}) {
  const ticks = rulerTicks(docAt, length)
  const top = side === "top"
  // On whole pixels, and in from the edge the painting is on.
  const marks = ticks
    .map(({ at, labelled }) => {
      const along = Math.round(at) + 0.5
      const from = RULER_SIZE - (labelled ? LONG_MARK : SHORT_MARK)
      return top
        ? `M${along},${from}V${RULER_SIZE}`
        : `M${from},${along}H${RULER_SIZE}`
    })
    .join("")
  const inner = RULER_SIZE - 0.5
  return (
    <svg
      data-testid={`ruler-${side}`}
      aria-label={top ? "Top ruler" : "Left ruler"}
      role="img"
      className={cn(
        "pointer-events-auto absolute top-0 left-0 touch-none bg-paper-raised/94",
        top ? "w-full cursor-row-resize" : "h-full cursor-col-resize"
      )}
      style={{ [top ? "height" : "width"]: RULER_SIZE }}
      onPointerDown={onPointerDown}
    >
      <path
        d={top ? `M0,${inner}H${length}` : `M${inner},0V${length}`}
        className="stroke-hairline"
      />
      <path d={marks} className="stroke-ink-3" />
      {ticks.map(({ value, at, labelled }) => {
        if (!labelled) return null
        const along = Math.round(at) + LABEL_GAP
        // Up the left ruler, and so back towards its mark from below it.
        const place = top
          ? { x: along, y: 11.75 }
          : { transform: `translate(12.75 ${along}) rotate(-90)` }
        return (
          <text
            key={value}
            {...place}
            textAnchor={top ? "start" : "end"}
            className="fill-ink-2 text-meta select-none"
          >
            {value}
          </text>
        )
      })}
    </svg>
  )
}

/** Beside the pointer, on whichever side of it there is room. */
function pillPlace(at: Point, width: number): React.CSSProperties {
  const above = at.y - PILL_GAP.above
  return {
    top: above > RULER_SIZE ? above : at.y + PILL_GAP.above - PILL_HEIGHT,
    ...(at.x + PILL_GAP.right + PILL_ROOM < width
      ? { left: at.x + PILL_GAP.right }
      : { right: width - at.x + PILL_GAP.right }),
  }
}

/** A resize cursor across the guide as it runs on screen. */
function guideCursor(
  axis: GuideAxis,
  toCss: (point: Point) => Point
): "col-resize" | "row-resize" {
  const a = toCss({ x: 0, y: 0 })
  const b = toCss(axis === "x" ? { x: 0, y: 1 } : { x: 1, y: 0 })
  return Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? "row-resize" : "col-resize"
}

/** The canvas element's CSS size, kept current as it is resized. */
function useCssSize(canvas: HTMLCanvasElement | null) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    if (!canvas) return
    const measure = () => {
      const bounds = canvas.getBoundingClientRect()
      setSize({ width: bounds.width, height: bounds.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvas])
  return size
}
