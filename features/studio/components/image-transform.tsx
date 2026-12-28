"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import type {
  Engine,
  EngineSnapshot,
  ImagePlacement,
  Snap,
  SnapTargets,
} from "@/engine"
import {
  canJoin,
  docToScreen,
  handlesShown,
  placementExtent,
  resolveSnap,
  handlePoints,
  movedPlacement,
  nudgedPlacement,
  placementCorners,
  rotatedPlacement,
  invertMatrix,
  scaledPlacement,
  type PlacementHandle,
  type ViewMatrix,
} from "@/engine"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { KeybindHint } from "@/features/commands/components/keybind-hint"
import { useBoundRegistry } from "@/features/commands/hooks/use-keybind-overrides"
import { cn } from "@/lib/utils"

import { writeNumber } from "../lib/number-text"
import { degreesOf } from "../lib/placement-readout"
import { studioCommands } from "../lib/studio-commands"
import { TransformBar } from "./transform-bar"

/**
 * The box an artist moves a placed image by (06).
 *
 * Every drag here is a placement — a position, a size, an angle — handed to
 * the engine, which renders the picture from the original each time. Nothing
 * in this file touches a pixel, which is exactly why a photograph can be
 * nudged all afternoon and stay as sharp as the file that was dropped.
 *
 * The box lives in document space and is drawn through the same view matrix
 * the canvas is presented with, so it stays on the picture through a zoom, a
 * pan, a canvas rotation and a flip without knowing anything about them.
 */

/** Fine nudges; the same step a selection has anywhere else. */
const NUDGE = 1
const COARSE_NUDGE = 10
/** How near a right angle a turn snaps, with the modifier held. */
const SNAP_STEP = Math.PI / 12
/** How near an edge or centre a drag is pulled onto it, in CSS pixels (15). */
const SNAP_REACH = 6
/** Behind every path control, whatever colour the artwork under it. */
const NODE_HALO = "#fff"
/** How far off the top edge the middle of the grip that turns the box is. */
const GRIP_GAP = 28.5
/** The line up to it, which stops short of the middle. */
const GRIP_STEM = 24
/** Past the edges of any view, for a line that crosses the whole window. */
const FAR = 1e6

/**
 * Snapping is suspended while Ctrl or Cmd is held (15): Shift already means
 * "keep the shape" or "step the angle", and Alt is the eyedropper.
 */
const snapSuspended = (event: { ctrlKey: boolean; metaKey: boolean }) =>
  event.ctrlKey || event.metaKey

type Point = { x: number; y: number }

/** Document pixels to CSS pixels of the canvas element. */
export function useDocumentToCss(
  canvas: HTMLCanvasElement | null,
  snapshot: EngineSnapshot
) {
  // The view matrix is in backing-store pixels; the overlay is laid out in
  // CSS pixels, so the two differ by whatever the display's density is.
  const [density, setDensity] = useState(1)
  useEffect(() => {
    if (!canvas) return
    const measure = () => {
      const bounds = canvas.getBoundingClientRect()
      setDensity(bounds.width > 0 ? canvas.width / bounds.width : 1)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvas])

  return useMemo(() => {
    const matrix = docToScreen(
      snapshot.view,
      { width: snapshot.width, height: snapshot.height },
      { width: canvas?.width ?? 1, height: canvas?.height ?? 1 }
    )
    const [a, b, c, d, e, f] = matrix
    // The view matrix is in backing pixels; one divide puts the whole affine
    // into the CSS pixels this overlay is laid out in.
    const scaled: ViewMatrix = [
      a / density,
      b / density,
      c / density,
      d / density,
      e / density,
      f / density,
    ]
    const inverse = invertMatrix(scaled)
    return {
      toCss: (point: Point) => ({
        x: scaled[0] * point.x + scaled[2] * point.y + scaled[4],
        y: scaled[1] * point.x + scaled[3] * point.y + scaled[5],
      }),
      toDoc: (point: Point) => ({
        x: inverse[0] * point.x + inverse[2] * point.y + inverse[4],
        y: inverse[1] * point.x + inverse[3] * point.y + inverse[5],
      }),
    }
  }, [snapshot.view, snapshot.width, snapshot.height, canvas, density])
}

type Drag =
  | { kind: "move"; from: Point; start: ImagePlacement }
  | { kind: "scale"; handle: PlacementHandle }
  | { kind: "rotate"; start: ImagePlacement; fromAngle: number }

type TransformProps = {
  engine: Engine
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
  /** Where the box's bar goes: at the top, with the other tools' bars. */
  barSlot: HTMLElement | null
}

/** A placed image's box: previews re-rendered from the original file (06). */
export function ImageTransform(props: TransformProps) {
  const transform = props.snapshot.imageTransform
  if (!transform) return null
  return (
    <TransformBox
      {...props}
      placement={transform.placement}
      snapTargets={transform.snapTargets}
      subject="image"
      commands={{
        adjust: "adjustImageTransform",
        commit: "commitImageTransform",
        cancel: "cancelImageTransform",
      }}
      detail={
        // The honest number. Above the picture's own resolution the extra
        // pixels are the resampler's invention, and saying so is the
        // difference between a tool and a stretch.
        transform.resolution > 1.005
          ? `${Math.round(transform.resolution * 100)}% — larger than the picture’s own detail`
          : `${Math.round(transform.resolution * 100)}% of the picture’s own detail`
      }
    />
  )
}

/**
 * A painted layer's box (13): the same handles, drawn from a snapshot of the
 * layer taken as it was picked up rather than from a file. With a selection,
 * the box is the selection's and only its pixels move (14).
 */
export function LayerTransform(props: TransformProps) {
  const transform = props.snapshot.layerTransform
  if (!transform) return null
  return (
    <TransformBox
      {...props}
      placement={transform.placement}
      snapTargets={transform.snapTargets}
      subject={transform.lifted ? "selection" : "layer"}
      commands={{
        adjust: "adjustLayerTransform",
        commit: "commitLayerTransform",
        cancel: "cancelLayerTransform",
      }}
    />
  )
}

/** The selected objects stay visible before their transform is opened. */
export function VectorSelection({
  engine,
  snapshot,
  canvas,
}: {
  engine: Engine
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const box = snapshot.vectorSelectionBounds
  if (!box || snapshot.vectorTransform || snapshot.tool !== "objectSelect")
    return null
  const points = [
    toCss({ x: box.x, y: box.y }),
    toCss({ x: box.x + box.width, y: box.y }),
    toCss({ x: box.x + box.width, y: box.y + box.height }),
    toCss({ x: box.x, y: box.y + box.height }),
  ]
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-label="Selected vector objects"
    >
      <polygon
        points={points.map((p) => `${p.x},${p.y}`).join(" ")}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <circle
        cx={points[0].x}
        cy={points[0].y}
        r={5}
        fill="var(--primary)"
        className="pointer-events-auto cursor-move"
        aria-label="Transform selected objects"
        onPointerDown={() =>
          void engine.dispatch({ type: "beginVectorTransform" })
        }
      />
    </svg>
  )
}

export function VectorTransform(props: TransformProps) {
  const transform = props.snapshot.vectorTransform
  if (!transform) return null
  return (
    <TransformBox
      {...props}
      placement={transform.placement}
      snapTargets={transform.snapTargets}
      subject="objects"
      commands={{
        adjust: "adjustVectorPlacement",
        commit: "commitVectorTransform",
        cancel: "cancelVectorTransform",
      }}
    />
  )
}

function TransformBox({
  engine,
  snapshot,
  canvas,
  barSlot,
  placement,
  snapTargets,
  subject,
  commands,
  detail,
}: TransformProps & {
  placement: ImagePlacement
  snapTargets: SnapTargets
  subject: "image" | "layer" | "selection" | "objects"
  commands: {
    adjust:
      | "adjustImageTransform"
      | "adjustLayerTransform"
      | "adjustVectorPlacement"
    commit:
      | "commitImageTransform"
      | "commitLayerTransform"
      | "commitVectorTransform"
    cancel:
      | "cancelImageTransform"
      | "cancelLayerTransform"
      | "cancelVectorTransform"
  }
  detail?: string
}) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const drag = useRef<Drag | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const offPaper = useId()
  /** The lines a drag is snapped onto right now, drawn as guides. */
  const [guides, setGuides] = useState<Snap["guides"] | null>(null)
  /** Those it last was, which mark the corners that lie on them after it. */
  const [landed, setLanded] = useState<Snap["guides"] | null>(null)
  /** The handle the hand has hold of, if it is scaling the box. */
  const [holding, setHolding] = useState<PlacementHandle | null>(null)
  /** Where the pointer is while it turns the box, for the angle beside it. */
  const [turningAt, setTurningAt] = useState<Point | null>(null)

  const adjust = useCallback(
    (next: ImagePlacement) => {
      void engine
        .dispatch({ type: commands.adjust, placement: next })
        .catch(() => {
          // A placement the engine will not take — dragged to nothing, or
          // past what it will render — simply does not move the box.
        })
    },
    [engine, commands.adjust]
  )

  // The box takes the keyboard as soon as it appears: the arrow keys are how
  // a placement is put exactly where it belongs, and hunting for something to
  // click first would be in the way of that.
  useEffect(() => {
    box.current?.focus()
  }, [])

  /** Where the pointer is over the canvas, in CSS pixels. */
  const pointerAt = (event: { clientX: number; clientY: number }): Point => {
    const bounds = canvas?.getBoundingClientRect()
    return {
      x: event.clientX - (bounds?.left ?? 0),
      y: event.clientY - (bounds?.top ?? 0),
    }
  }
  const pointerIn = (event: { clientX: number; clientY: number }) =>
    toDoc(pointerAt(event))

  const angleTo = (point: Point) =>
    Math.atan2(point.y - placement.y, point.x - placement.x)

  /** The snap reach in document pixels, at the zoom the artist is at. */
  const reach = () => {
    const origin = toDoc({ x: 0, y: 0 })
    const along = toDoc({ x: SNAP_REACH, y: 0 })
    return Math.hypot(along.x - origin.x, along.y - origin.y)
  }

  const snapTo = (snap: Snap | null) => {
    setGuides(snap?.guides ?? null)
    setLanded(snap?.guides ?? null)
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const active = drag.current
    if (!active) return
    const point = pointerIn(event)
    const snapping = snapshot.snapping && !snapSuspended(event)
    if (active.kind === "move") {
      const moved = movedPlacement(active.start, {
        dx: point.x - active.from.x,
        dy: point.y - active.from.y,
      })
      const snap = snapping
        ? resolveSnap(placementExtent(moved), snapTargets, reach())
        : null
      snapTo(snap)
      adjust(snap ? movedPlacement(moved, snap) : moved)
    } else if (active.kind === "scale") {
      // The handle itself is what snaps, along the axes it moves, so the
      // edge it drags lands on a line. Only an upright box's edges are
      // upright, and a corner that keeps the shape moves both edges from one
      // axis's demand, so those are left to the hand.
      const horizontal = active.handle !== "top" && active.handle !== "bottom"
      const vertical = active.handle !== "left" && active.handle !== "right"
      const keepsShape = !event.shiftKey && horizontal && vertical
      const snap =
        snapping && placement.rotation === 0 && !keepsShape
          ? resolveSnap(
              { ...point, width: 0, height: 0 },
              {
                x: horizontal ? snapTargets.x : [],
                y: vertical ? snapTargets.y : [],
              },
              reach()
            )
          : null
      snapTo(snap)
      const to = snap ? { x: point.x + snap.dx, y: point.y + snap.dy } : point
      adjust(
        scaledPlacement(placement, active.handle, to, {
          // A corner keeps the picture's shape, because a stretched
          // photograph is nearly always a mistake; Shift is how stretching is
          // asked for on purpose, and an edge handle is one axis anyway.
          preserveAspect: !event.shiftKey && active.handle.includes("-"),
        })
      )
    } else {
      setTurningAt(pointerAt(event))
      const turned = active.start.rotation + (angleTo(point) - active.fromAngle)
      adjust(
        rotatedPlacement(
          placement,
          event.shiftKey ? Math.round(turned / SNAP_STEP) * SNAP_STEP : turned
        )
      )
    }
  }

  const begin = (event: React.PointerEvent<SVGElement>, next: Drag) => {
    event.preventDefault()
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture(event.pointerId)
    drag.current = next
  }

  const end = (event: React.PointerEvent) => {
    if (!drag.current) return
    drag.current = null
    setGuides(null)
    setHolding(null)
    setTurningAt(null)
    ;(event.target as Element).releasePointerCapture?.(event.pointerId)
  }

  const commit = () => void engine.dispatch({ type: commands.commit })
  const cancel = () => void engine.dispatch({ type: commands.cancel })

  const paperEdge = [
    { x: 0, y: 0 },
    { x: snapshot.width, y: 0 },
    { x: snapshot.width, y: snapshot.height },
    { x: 0, y: snapshot.height },
  ].map((corner) => {
    const { x, y } = toCss(corner)
    return `${x},${y}`
  })
  const handles = handlePoints(placement)
  const { at, outline, stem, grip, angle } = boxMarks(placement, toCss)
  /** On a line the box was snapped to, whichever way it runs. */
  const onLine = ({ x, y }: Point) =>
    snapshot.snapping &&
    !!landed &&
    ((landed.x !== null && Math.abs(landed.x - x) < ON_LINE) ||
      (landed.y !== null && Math.abs(landed.y - y) < ON_LINE))

  return (
    <div
      ref={box}
      role="group"
      tabIndex={-1}
      aria-label={
        subject === "image"
          ? "Move, scale or rotate the placed image"
          : `Move, scale or rotate the ${subject}`
      }
      data-testid={`${subject}-transform`}
      className="absolute inset-0 outline-none"
      onKeyUp={(event) => {
        // Letting go of the suspend key shows nothing stale; the next move
        // snaps again.
        if (event.key === "Control" || event.key === "Meta") setGuides(null)
      }}
      onKeyDown={(event) => {
        if (event.key === "Control" || event.key === "Meta") setGuides(null)
        const step = event.shiftKey ? COARSE_NUDGE : NUDGE
        const nudge = (dx: number, dy: number) => {
          event.preventDefault()
          adjust(nudgedPlacement(placement, { dx: dx * step, dy: dy * step }))
        }
        // Typing a number is not a nudge or a commit; Escape still cancels.
        if (event.target instanceof HTMLInputElement && event.key !== "Escape")
          return
        if (event.key === "ArrowLeft") nudge(-1, 0)
        else if (event.key === "ArrowRight") nudge(1, 0)
        else if (event.key === "ArrowUp") nudge(0, -1)
        else if (event.key === "ArrowDown") nudge(0, 1)
        else if (event.key === "Enter") {
          // From any button too, which would take the key for a press.
          event.preventDefault()
          // Still held from choosing the command that brought the box up.
          if (event.repeat) return
          if (event.target === cancelButton.current) cancel()
          else commit()
        } else if (event.key === "Escape") {
          event.preventDefault()
          cancel()
        } else if (
          event.key === "Tab" &&
          !event.shiftKey &&
          event.target === box.current
        ) {
          // To the bar, which stands with the studio's controls and not here.
          const first = barSlot?.querySelector<HTMLElement>("button")
          if (!first) return
          event.preventDefault()
          first.focus()
        }
      }}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        // The box is the only thing on this layer that takes a pointer: the
        // rest of the canvas is still the canvas.
        style={{ pointerEvents: "none" }}
      >
        {guides?.x != null && (
          <GuideLine
            data-testid="snap-guide-x"
            ends={[
              toCss({ x: guides.x, y: -FAR }),
              toCss({ x: guides.x, y: FAR }),
            ]}
          />
        )}
        {guides?.y != null && (
          <GuideLine
            data-testid="snap-guide-y"
            ends={[
              toCss({ x: -FAR, y: guides.y }),
              toCss({ x: FAR, y: guides.y }),
            ]}
          />
        )}
        <polygon
          points={outline}
          className="fill-transparent stroke-ink"
          style={{ pointerEvents: "fill", cursor: "move" }}
          onPointerDown={(event) =>
            begin(event, {
              kind: "move",
              from: pointerIn(event),
              start: placement,
            })
          }
        />
        <path d={stem} className="stroke-ink" />
        <circle
          cx={at.centre.x}
          cy={at.centre.y}
          r={4.5}
          data-testid="transform-pivot"
          className="fill-none stroke-ink"
        />
        {/* Past the painting's edge the box lies on the surround, which is the
            theme's: ink against the paper would be lost on it in dark. */}
        <clipPath id={offPaper}>
          <path
            clipRule="evenodd"
            d={`M-1e5,-1e5H1e5V1e5H-1e5ZM${paperEdge.join("L")}Z`}
          />
        </clipPath>
        <g
          data-testid="transform-box-off-paper"
          clipPath={`url(#${offPaper})`}
          className="fill-none stroke-(--surround-ink)"
        >
          <path d={`M${outline}Z${stem}`} />
          <circle cx={at.centre.x} cy={at.centre.y} r={4.5} />
        </g>
        <Handle
          data-testid="transform-handle-rotate"
          at={grip}
          cursor="grab"
          onPointerDown={(event) => {
            setTurningAt(pointerAt(event))
            begin(event, {
              kind: "rotate",
              start: placement,
              fromAngle: angleTo(pointerIn(event)),
            })
          }}
        >
          <circle r={5} />
        </Handle>
        {SCALE_HANDLES.map((name) => {
          // A whole edge on a line is marked at its ends, as drawn; the middle
          // of one only while it is what the hand has hold of.
          const snapped =
            (name.includes("-") || holding === name) && onLine(handles[name])
          return (
            <Handle
              key={name}
              data-testid={`transform-handle-${name}`}
              data-snapped={snapped || undefined}
              at={at[name]}
              angle={angle}
              cursor="pointer"
              onPointerDown={(event) => {
                setHolding(name)
                begin(event, { kind: "scale", handle: name })
              }}
            >
              <rect x={-3.5} y={-3.5} width={7} height={7} />
              {snapped && (
                <path
                  d="M0-4.24L4.24 0L0 4.24L-4.24 0Z"
                  className="fill-vermilion stroke-none"
                />
              )}
            </Handle>
          )
        })}
      </svg>

      {turningAt && (
        <output
          data-testid="transform-angle"
          className="pointer-events-none absolute flex h-6 items-center rounded-full bg-ink/90 px-2.5 text-meta text-paper tabular-nums"
          style={{ left: turningAt.x + 19, top: turningAt.y - 46 }}
        >
          {writeNumber(degreesOf(placement.rotation), 0)}°
        </output>
      )}

      {barSlot &&
        createPortal(
          <TransformBar
            placement={placement}
            detail={detail}
            turning={!!turningAt}
            snapping={snapshot.snapping}
            cancelRef={cancelButton}
            onChange={adjust}
            onSnapping={() =>
              void engine.dispatch({
                type: "setSnapping",
                enabled: !snapshot.snapping,
              })
            }
            onCancel={cancel}
            onApply={commit}
          />,
          barSlot
        )}
    </div>
  )
}

const SCALE_HANDLES: readonly PlacementHandle[] = [
  "top-left",
  "top",
  "top-right",
  "right",
  "bottom-right",
  "bottom",
  "bottom-left",
  "left",
]

/** As near a line as counts as on it, in document pixels. */
const ON_LINE = 0.01

/**
 * Where the box's marks go on the screen, in CSS pixels: its 1 px line inside
 * its edges, and what stands off them at one size whatever the zoom. Square
 * with the screen it is drawn on whole pixels, or every line of it would blur
 * over two.
 */
function boxMarks(placement: ImagePlacement, toCss: (point: Point) => Point) {
  const at = { ...handlePoints(placement), centre: placement as Point }
  const [topLeft, topRight, , bottomLeft] =
    placementCorners(placement).map(toCss)
  const across = unit(topLeft, topRight)
  const down = unit(topLeft, bottomLeft)
  const square = Math.abs(across.x * across.y) < 1e-6
  const marks = Object.fromEntries(
    Object.entries(at).map(([name, point]) => {
      const { x, y } = toCss(point)
      return [name, square ? { x: Math.round(x), y: Math.round(y) } : { x, y }]
    })
  ) as Record<keyof typeof at, Point>
  /** So far along the box's top edge, and so far down from it. */
  const off = (from: Point, right: number, below: number): Point => ({
    x: from.x + across.x * right + down.x * below,
    y: from.y + across.y * right + down.y * below,
  })
  const outline = [
    off(marks["top-left"], 0.5, 0.5),
    off(marks["top-right"], -0.5, 0.5),
    off(marks["bottom-right"], -0.5, -0.5),
    off(marks["bottom-left"], 0.5, -0.5),
  ]
    .map(({ x, y }) => `${x},${y}`)
    .join(" ")
  const foot = off(marks.top, 0.5, 0)
  const head = off(foot, 0, -GRIP_STEM)
  return {
    at: marks,
    outline,
    stem: `M${foot.x},${foot.y}L${head.x},${head.y}`,
    grip: off(foot, 0, -GRIP_GAP),
    angle: (Math.atan2(across.y, across.x) * 180) / Math.PI,
  }
}

/** One pixel's step from one point towards another, or none if they meet. */
function unit(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
}

/** A handle, drawn about its middle and easier to take hold of than to see. */
function Handle({
  at,
  angle = 0,
  cursor,
  children,
  ...props
}: Omit<React.ComponentProps<"g">, "transform"> & {
  at: Point
  /** How far the box is turned on the screen, in degrees. */
  angle?: number
  cursor: string
}) {
  return (
    <g
      transform={`translate(${at.x} ${at.y}) rotate(${angle})`}
      className="fill-paper-raised stroke-ink"
      style={{ pointerEvents: "all", cursor }}
      {...props}
    >
      <rect
        x={-8}
        y={-8}
        width={16}
        height={16}
        className="fill-none stroke-none"
      />
      {children}
    </g>
  )
}

/**
 * The line a drag has snapped to, right across the window, and on whole pixels
 * like the box when it runs straight up or along.
 */
function GuideLine({
  ends: [from, to],
  ...props
}: React.ComponentProps<"line"> & { ends: readonly [Point, Point] }) {
  const upright = Math.abs(from.x - to.x) < 1e-3
  const level = Math.abs(from.y - to.y) < 1e-3
  const x = (at: number) => (upright ? Math.round(at) + 0.5 : at)
  const y = (at: number) => (level ? Math.round(at) + 0.5 : at)
  return (
    <line
      x1={x(from.x)}
      y1={y(from.y)}
      x2={x(to.x)}
      y2={y(to.y)}
      className="stroke-vermilion"
      {...props}
    />
  )
}

/** The engine owns pointer input; this overlay only displays editable nodes. */
export function VectorNodes({
  engine,
  snapshot,
  canvas,
}: {
  engine: Engine
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const overlay = useRef<SVGSVGElement>(null)
  useEffect(() => {
    return engine.observeVectorControls((objects, penNodes) => {
      const svg = overlay.current
      if (!svg) return
      const paths =
        snapshot.tool === "pen"
          ? [
              {
                id: "draft",
                transform: [1, 0, 0, 1, 0, 0] as const,
                nodes: penNodes,
                object: null,
              },
            ]
          : objects.flatMap((o) =>
              o.geometry.kind === "path"
                ? [
                    {
                      id: o.id,
                      transform: o.transform,
                      nodes: o.geometry.nodes,
                      object: o,
                    },
                  ]
                : []
            )
      const fragment = document.createDocumentFragment()
      const element = (
        tag: "line" | "circle" | "rect" | "polygon",
        attributes: Record<string, string | number>
      ) => {
        const node = document.createElementNS("http://www.w3.org/2000/svg", tag)
        for (const [key, value] of Object.entries(attributes))
          node.setAttribute(key, String(value))
        fragment.appendChild(node)
      }
      // Each control is drawn over a white halo, so it reads on dark ink
      // as well as light: the artwork can be any colour, the halo cannot.
      const haloed = (
        tag: "line" | "circle" | "rect" | "polygon",
        attributes: Record<string, string | number>
      ) => {
        element(tag, {
          ...attributes,
          fill: tag === "line" ? "none" : NODE_HALO,
          stroke: NODE_HALO,
          "stroke-width": 3,
        })
        element(tag, attributes)
      }
      for (const path of paths) {
        const [a, b, c, d, e, f] = path.transform
        const screen = (p: { x: number; y: number }) =>
          toCss({ x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f })
        path.nodes.forEach((node, index) => {
          const anchor = screen(node)
          // The pen shows every handle it is drawing; the node tool only
          // those of the selected nodes and their neighbours, as Inkscape.
          const handles =
            !path.object ||
            handlesShown(path.object, index, snapshot.vectorNodes)
          for (const handle of handles ? [node.in, node.out] : []) {
            if (!handle) continue
            const point = screen(handle)
            haloed("line", {
              x1: anchor.x,
              y1: anchor.y,
              x2: point.x,
              y2: point.y,
              stroke: "var(--primary)",
              "stroke-width": 1,
            })
            haloed("circle", {
              cx: point.x,
              cy: point.y,
              r: 3,
              fill: NODE_HALO,
              stroke: "var(--primary)",
            })
          }
          const selected = snapshot.vectorNodes.some(
            (n) => n.objectId === path.id && n.index === index
          )
          // Each type its own marker, as Inkscape: a cusp a diamond, a
          // smooth node a square, a symmetric one a square with a dot, an
          // auto node a circle.
          const paint = {
            fill: selected ? "var(--primary)" : NODE_HALO,
            stroke: "var(--primary)",
          }
          const { x, y } = anchor
          if (node.type === "cusp")
            haloed("polygon", {
              points: `${x},${y - 5} ${x + 5},${y} ${x},${y + 5} ${x - 5},${y}`,
              ...paint,
            })
          else if (node.type === "auto")
            haloed("circle", { cx: x, cy: y, r: 4, ...paint })
          else
            haloed("rect", {
              x: x - 4,
              y: y - 4,
              width: 8,
              height: 8,
              ...paint,
            })
          if (node.type === "symmetric")
            element("circle", {
              cx: x,
              cy: y,
              r: 1.5,
              fill: selected ? NODE_HALO : "var(--primary)",
            })
        })
      }
      svg.replaceChildren(fragment)
    })
  }, [engine, snapshot.tool, snapshot.vectorNodes, toCss])
  if (snapshot.tool !== "node" && snapshot.tool !== "pen") return null
  return (
    <>
      <svg
        ref={overlay}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        aria-label="Path anchors and handles"
      />
      <ToolHint>
        {snapshot.tool === "pen" ? (
          <>
            <span>Click anchors · drag handles · click first to close</span>
            <Button
              size="sm"
              variant="outline"
              disabled={snapshot.penNodes.length < 2}
              onClick={() => void engine.dispatch({ type: "finishPenPath" })}
            >
              Finish open path
            </Button>
          </>
        ) : (
          <>
            <span>
              {snapshot.vectorHandleHeld
                ? "Ctrl snaps to 15° · Alt keeps the length · Shift mirrors a cusp · Ctrl+click retracts"
                : "Click or drag to select nodes · Shift adds · double-click a segment to add · Shift+drag a bare anchor pulls a handle"}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {nodeCount(snapshot)}
            </span>
            <JoinButtons engine={engine} snapshot={snapshot} />
          </>
        )}
      </ToolHint>
    </>
  )
}

/**
 * Join and join-with-segment, shown while the selection has ends to join:
 * two open curves, one to close, or two end nodes (Shift+J, Alt+J).
 */
function JoinButtons({
  engine,
  snapshot,
}: {
  engine: Engine
  snapshot: EngineSnapshot
}) {
  const commands = useBoundRegistry(studioCommands)
  const able = (mode: "merge" | "segment") =>
    canJoin(
      snapshot.vectorPaths,
      snapshot.vectorNodes,
      mode,
      snapshot.vectorSelection
    )
  const merge = able("merge"),
    segment = able("segment")
  if (!merge && !segment) return null
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="sm"
            variant="outline"
            aria-disabled={!merge}
            onClick={() => void engine.dispatch({ type: "joinVectorNodes" })}
          >
            Join
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {merge ? (
            <KeybindHint registry={commands} id="node.join" />
          ) : (
            "Select two path ends"
          )}
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="sm"
            variant="outline"
            aria-disabled={!segment}
            onClick={() =>
              void engine.dispatch({ type: "joinVectorNodes", segment: true })
            }
          >
            Join with segment
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {segment ? (
            <KeybindHint registry={commands} id="node.joinWithSegment" />
          ) : (
            "Select two path ends"
          )}
        </TooltipContent>
      </Tooltip>
    </>
  )
}

/** "3 of 12 nodes selected", over the paths being edited. */
function nodeCount(snapshot: EngineSnapshot) {
  const total = snapshot.vectorPaths.reduce(
    (sum, o) =>
      sum + (o.geometry.kind === "path" ? o.geometry.nodes.length : 0),
    0
  )
  return total
    ? `${snapshot.vectorNodes.length} of ${total} nodes selected`
    : "No path selected"
}

/** How a polygon is closed, shown while the tool is in the hand. */
export function PolygonHint({ snapshot }: { snapshot: EngineSnapshot }) {
  if (snapshot.tool !== "polygon") return null
  return (
    <ToolHint inert>
      Click corners · click the first, double-click or press Enter to close
    </ToolHint>
  )
}

/** The bar above the bottom edge that says how the tool in the hand is used. */
function ToolHint({
  children,
  inert = false,
}: {
  children: React.ReactNode
  /** Words only, so clicks pass through it to the canvas. */
  inert?: boolean
}) {
  return (
    <div
      className={cn(
        "absolute bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-lg raised p-2 text-xs max-[940px]:bottom-32",
        inert && "pointer-events-none"
      )}
    >
      {children}
    </div>
  )
}
