"use client"

import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"

import type {
  Engine,
  EngineSnapshot,
  ImagePlacement,
  Snap,
  SnapTargets,
} from "@/engine"
import {
  docToScreen,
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
import { usePlatform } from "@/features/commands/hooks/use-keybinds"
import { formatChord } from "@/features/commands/lib/chord"

import { boxCorners, grownCorners, svgPoints, unit } from "../lib/box-corners"
import { writeNumber } from "../lib/number-text"
import { degreesOf } from "../lib/placement-readout"
import { CanvasPill } from "./canvas-pill"
import { GuideLine } from "./guide-line"
import { KeyHintPill } from "./key-hint-pill"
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
/** How far off what it is round a selection's box is. */
const SELECTION_GAP = 4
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

/** A corner taken hold of while there was no box yet to scale by it. */
type Taken = { handle: PlacementHandle; pointerId: number }

/** The corners of a selection's box, in the order `boxCorners` has them. */
const CORNERS = [
  "top-left",
  "top-right",
  "bottom-right",
  "bottom-left",
] as const satisfies readonly PlacementHandle[]

/**
 * The selected objects, boxed a little way off. Taking hold of a corner is how
 * the box they are moved, scaled and turned by is brought up.
 */
function VectorSelection({
  engine,
  snapshot,
  canvas,
  onTake,
}: Omit<TransformProps, "barSlot"> & { onTake(taken: Taken): void }) {
  const { toCss } = useDocumentToCss(canvas, snapshot)
  const box = snapshot.vectorSelectionBounds
  if (!box || snapshot.tool !== "objectSelect") return null
  const corners = boxCorners(box).map(toCss)
  const outline = svgPoints(grownCorners(corners, SELECTION_GAP - 0.5))
  const across = unit(corners[0], corners[1])
  return (
    <svg
      data-testid="vector-selection"
      aria-label="Selected vector objects"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <polygon points={outline} className="fill-none stroke-ink" />
      <OffPaper snapshot={snapshot} toCss={toCss}>
        <polygon points={outline} />
      </OffPaper>
      {grownCorners(corners, SELECTION_GAP).map((at, index) => (
        <Handle
          key={CORNERS[index]}
          data-testid={`selection-handle-${CORNERS[index]}`}
          at={at}
          angle={(Math.atan2(across.y, across.x) * 180) / Math.PI}
          cursor="pointer"
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.preventDefault()
            onTake({ handle: CORNERS[index], pointerId: event.pointerId })
            void engine.dispatch({ type: "beginVectorTransform" })
          }}
        >
          <SquareMark />
        </Handle>
      ))}
    </svg>
  )
}

/** The selected objects' own box, and once it is up the one that moves them. */
export function VectorTransform(props: TransformProps) {
  const [taken, setTaken] = useState<Taken | null>(null)
  const transform = props.snapshot.vectorTransform
  // Let go before the box came up, the press only brings it up.
  useEffect(() => {
    const letGo = () => setTaken(null)
    window.addEventListener("pointerup", letGo)
    window.addEventListener("pointercancel", letGo)
    return () => {
      window.removeEventListener("pointerup", letGo)
      window.removeEventListener("pointercancel", letGo)
    }
  }, [])
  if (!transform) return <VectorSelection {...props} onTake={setTaken} />
  return (
    <TransformBox
      {...props}
      placement={transform.placement}
      snapTargets={transform.snapTargets}
      subject="objects"
      taken={taken}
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
  taken,
  commands,
  detail,
}: TransformProps & {
  placement: ImagePlacement
  snapTargets: SnapTargets
  subject: "image" | "layer" | "selection" | "objects"
  /** The corner the hand already has hold of as the box comes up, if any. */
  taken?: Taken | null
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
  const platform = usePlatform()
  const drag = useRef<Drag | null>(null)
  /** Where the box is, ahead of the render after it was last asked to go. */
  const latest = useRef(placement)
  useLayoutEffect(() => {
    latest.current = placement
  }, [placement])
  const box = useRef<HTMLDivElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  /** The lines a drag is snapped onto right now, drawn as guides. */
  const [guides, setGuides] = useState<Snap["guides"] | null>(null)
  /** Those it last was, which mark the corners that lie on them after it. */
  const [landed, setLanded] = useState<Snap["guides"] | null>(null)
  /** The handle the hand has hold of, if it is scaling the box. */
  const [holding, setHolding] = useState(taken?.handle ?? null)
  /** Where the pointer is while it turns the box, for the angle beside it. */
  const [turningAt, setTurningAt] = useState<Point | null>(null)

  const adjust = useCallback(
    (next: ImagePlacement) => {
      latest.current = next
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
  useEffect(() => box.current?.focus(), [])

  // A press that began on a selection's handle, gone now, goes on in here.
  useEffect(() => {
    if (!taken) return
    box.current?.setPointerCapture(taken.pointerId)
    drag.current = { kind: "scale", handle: taken.handle }
  }, [taken])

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
    Math.atan2(point.y - latest.current.y, point.x - latest.current.x)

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

  // A press on the box leaves the keyboard where it is, so a field being typed
  // in is left here, which sets it.
  const leaveField = () => {
    if (document.activeElement instanceof HTMLInputElement) box.current?.focus()
  }

  // The keys that change the drag in hand. An edge goes one way whatever is
  // held, so there is nothing to say of it.
  const hint = turningAt
    ? "Step by 15°"
    : holding?.includes("-")
      ? "Free proportions"
      : null

  const commit = () => void engine.dispatch({ type: commands.commit })
  const cancel = () => void engine.dispatch({ type: commands.cancel })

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
          const first = barSlot?.querySelector<HTMLElement>("input, button")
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
        onPointerDownCapture={leaveField}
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
              start: latest.current,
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
        <OffPaper
          snapshot={snapshot}
          toCss={toCss}
          data-testid="transform-box-off-paper"
        >
          <path d={`M${outline}Z${stem}`} />
          <circle cx={at.centre.x} cy={at.centre.y} r={4.5} />
        </OffPaper>
        <Handle
          data-testid="transform-handle-rotate"
          at={grip}
          cursor="grab"
          onPointerDown={(event) => {
            setTurningAt(pointerAt(event))
            begin(event, {
              kind: "rotate",
              start: latest.current,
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
              <SquareMark />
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
        <CanvasPill
          data-testid="transform-angle"
          style={{ left: turningAt.x + 19, top: turningAt.y - 46 }}
        >
          {writeNumber(degreesOf(placement.rotation), 0)}°
        </CanvasPill>
      )}

      {barSlot &&
        createPortal(
          <>
            <TransformBar
              placement={placement}
              detail={detail}
              snapping={snapshot.snapping}
              cancelRef={cancelButton}
              onChange={adjust}
              onSnapping={() =>
                void engine.dispatch({
                  type: "setSnapping",
                  enabled: !snapshot.snapping,
                })
              }
              onLeaveField={() => box.current?.focus()}
              onCancel={cancel}
              onApply={commit}
            />
            {hint && (
              <KeyHintPill hints={[[formatChord("shift", platform), hint]]} />
            )}
          </>,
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

/** The 8 px square a box is taken hold of by, about its middle. */
const SquareMark = () => <rect x={-3.5} y={-3.5} width={7} height={7} />

/**
 * What of a box is past the painting's edge, drawn again: there it lies on the
 * surround, which is the theme's, and ink against the paper would be lost on
 * that in dark.
 */
function OffPaper({
  snapshot,
  toCss,
  children,
  ...props
}: React.ComponentProps<"g"> & {
  snapshot: Pick<EngineSnapshot, "width" | "height">
  toCss(point: Point): Point
  children: ReactNode
}) {
  const id = useId()
  const { width, height } = snapshot
  const paper = boxCorners({ x: 0, y: 0, width, height }).map(toCss)
  return (
    <>
      <clipPath id={id}>
        <path
          clipRule="evenodd"
          d={`M-1e5,-1e5H1e5V1e5H-1e5ZM${svgPoints(paper)}Z`}
        />
      </clipPath>
      <g
        clipPath={`url(#${id})`}
        className="fill-none stroke-(--surround-ink)"
        {...props}
      >
        {children}
      </g>
    </>
  )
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
