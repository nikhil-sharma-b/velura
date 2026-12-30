"use client"

import { useEffect, useRef } from "react"

import {
  type Engine,
  type EngineSnapshot,
  handlesShown,
  NODE_REACH,
  type NodeUnder,
  nodeUnder,
  type PathNode,
  PATH_CLOSE_REACH,
  type VectorNode,
  type VectorObject,
} from "@/engine"

import { squareMark } from "../lib/canvas-marks"
import { overCanvas, type Point, usePointerAt } from "../lib/use-pointer-at"
import { useDocumentToCss } from "./image-transform"

type OverlayProps = {
  engine: Pick<Engine, "observeVectorControls">
  snapshot: EngineSnapshot
  canvas: HTMLCanvasElement | null
}

// Each mark is drawn about its middle, its 1 px line inside its edge, and on
// whole pixels so that the line is one.

/** `reach` is half the mark's width, less half its line. */
const circle = ({ x, y }: Point, reach: number) =>
  `M${x - reach},${y}a${reach},${reach} 0 1,0 ${2 * reach},0a${reach},${reach} 0 1,0 ${-2 * reach},0z`

const diamond = ({ x, y }: Point, reach: number) =>
  `M${Math.round(x)},${Math.round(y) - reach}l${reach},${reach} ${-reach},${reach} ${-reach},${-reach}z`

const line = (from: Point, to: Point) => `M${from.x},${from.y}L${to.x},${to.y}`

/** Half of a handle, an anchor of the pen's and a node, less half their line. */
const HANDLE = 3.5
const ANCHOR = 3.5
const NODE = 4.5

/** Each type has its own marker, as in Inkscape. */
function marker(type: PathNode["type"], at: Point) {
  if (type === "cusp") return diamond(at, NODE)
  return type === "auto" ? circle(at, NODE) : squareMark(at, NODE)
}

/** Calls `follow` as the pointer moves over the canvas, and as it leaves. */
function followPointer(
  canvas: HTMLCanvasElement,
  follow: (event: PointerEvent) => void
) {
  const moves = ["pointermove", "pointerdown", "pointerup", "pointerleave"]
  const listener = follow as (event: Event) => void
  for (const move of moves) canvas.addEventListener(move, listener)
  return () => {
    for (const move of moves) canvas.removeEventListener(move, listener)
  }
}

/**
 * The path the pen is drawing: its nodes, the last in ink with the handles it
 * is given, and a dashed line on to the pointer. The first node is ringed
 * while a click would close the path on it.
 *
 * As a lasso is, it is drawn straight into the SVG and not through React.
 */
export function PenPath({ engine, snapshot, canvas }: OverlayProps) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const { zoom } = snapshot.view
  const at = usePointerAt(canvas)
  const next = useRef<SVGPathElement>(null)
  const handles = useRef<SVGPathElement>(null)
  const placed = useRef<SVGPathElement>(null)
  const current = useRef<SVGPathElement>(null)
  const closes = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!canvas) return
    let nodes: readonly PathNode[] = []
    let pulling = false

    const draw = () => {
      const last = nodes.at(-1)
      const hand = pulling ? null : overCanvas(canvas, at.current)
      const under = hand && toDoc(hand)
      const [first] = nodes
      const closing =
        !!under &&
        nodes.length > 1 &&
        Math.hypot(under.x - first.x, under.y - first.y) <
          PATH_CLOSE_REACH / zoom
      const anchors = nodes.map(toCss)
      const end = closing ? anchors[0] : hand
      next.current?.setAttribute(
        "d",
        last && end ? line(anchors.at(-1)!, end) : ""
      )
      const [back, ahead] = [last?.in, last?.out].map(
        (handle) => handle && toCss(handle)
      )
      handles.current?.setAttribute(
        "d",
        [back, ahead]
          .map((handle) => (handle ? line(anchors.at(-1)!, handle) : ""))
          .join("")
      )
      placed.current?.setAttribute(
        "d",
        [
          back && circle(back, HANDLE),
          !pulling && ahead && circle(ahead, HANDLE),
          ...anchors
            .slice(closing ? 1 : 0, -1)
            .map((anchor) => squareMark(anchor, ANCHOR)),
        ]
          .filter(Boolean)
          .join("")
      )
      current.current?.setAttribute(
        "d",
        [
          last && squareMark(anchors.at(-1)!, ANCHOR),
          pulling && ahead && circle(ahead, HANDLE + 1),
        ]
          .filter(Boolean)
          .join("")
      )
      const ring = closes.current
      if (!ring) return
      ring.style.display = closing ? "" : "none"
      if (!closing) return
      ring.setAttribute("cx", `${Math.round(anchors[0].x)}`)
      ring.setAttribute("cy", `${Math.round(anchors[0].y)}`)
    }

    const unfollow = followPointer(canvas, draw)
    const stop = engine.observeVectorControls((_, penNodes, placing) => {
      nodes = penNodes
      pulling = placing
      draw()
    })
    return () => {
      stop()
      unfollow()
    }
  }, [engine, canvas, at, toCss, toDoc, zoom])

  return (
    <svg
      aria-hidden
      data-testid="pen-path"
      className="pointer-events-none absolute inset-0 size-full overflow-visible stroke-ink"
    >
      <path
        ref={next}
        data-testid="pen-next"
        strokeDasharray="3 3"
        strokeOpacity={0.5}
        className="fill-none"
      />
      <path ref={handles} className="fill-none" />
      <path ref={placed} className="fill-paper-raised" />
      <path ref={current} data-testid="pen-current" className="fill-ink" />
      <circle
        ref={closes}
        r={5}
        strokeWidth={2}
        data-testid="pen-closes"
        style={{ display: "none" }}
        className="fill-paper-raised stroke-vermilion"
      />
    </svg>
  )
}

/**
 * The nodes of the paths being edited, each marked by its type and in ink
 * while it is selected, with the handles there are to pull. Under the pointer,
 * a node with no handle to pull is lined in vermilion, and on a segment the
 * point shows where a node would be added.
 */
export function PathNodes({
  engine,
  snapshot,
  canvas,
  onUnder,
}: OverlayProps & {
  /** What the pointer comes to on them, or null as it leaves or presses. */
  onUnder(under: NodeUnder["kind"] | null): void
}) {
  const { toCss, toDoc } = useDocumentToCss(canvas, snapshot)
  const { vectorNodes: selection } = snapshot
  const { zoom } = snapshot.view
  const at = usePointerAt(canvas)
  const handles = useRef<SVGPathElement>(null)
  const idle = useRef<SVGPathElement>(null)
  const selected = useRef<SVGPathElement>(null)
  const inkDots = useRef<SVGPathElement>(null)
  const paperDots = useRef<SVGPathElement>(null)
  const bare = useRef<SVGPathElement>(null)
  const insert = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!canvas) return
    let paths: readonly VectorObject[] = []
    let pressed = false
    /** The node under the pointer that has no handle yet. */
    let pointed: VectorNode | null = null

    const drawNodes = () => {
      const marks = { lines: "", idle: "", selected: "", ink: "", paper: "" }
      let lined = ""
      let linedHeld = false
      for (const object of paths) {
        if (object.geometry.kind !== "path") continue
        const [a, b, c, d, e, f] = object.transform
        const place = ({ x, y }: Point) =>
          toCss({ x: a * x + c * y + e, y: b * x + d * y + f })
        object.geometry.nodes.forEach((node, index) => {
          const anchor = place(node)
          // Only those of the selected nodes and their neighbours, as the
          // ones about to be bent.
          if (handlesShown(object, index, selection))
            for (const handle of [node.in, node.out]) {
              if (!handle) continue
              const end = place(handle)
              marks.lines += line(anchor, end)
              marks.idle += circle(end, HANDLE)
            }
          const held = selection.some(
            (n) => n.objectId === object.id && n.index === index
          )
          if (pointed?.objectId === object.id && pointed.index === index) {
            lined = marker(node.type, anchor)
            linedHeld = held
          } else marks[held ? "selected" : "idle"] += marker(node.type, anchor)
          if (node.type === "symmetric")
            marks[held ? "paper" : "ink"] += circle(
              { x: Math.round(anchor.x), y: Math.round(anchor.y) },
              1.5
            )
        })
      }
      handles.current?.setAttribute("d", marks.lines)
      idle.current?.setAttribute("d", marks.idle)
      selected.current?.setAttribute("d", marks.selected)
      inkDots.current?.setAttribute("d", marks.ink)
      paperDots.current?.setAttribute("d", marks.paper)
      bare.current?.setAttribute("d", lined)
      bare.current?.toggleAttribute("data-held", linedHeld)
    }

    const drawInsert = () => {
      const hand = pressed ? null : overCanvas(canvas, at.current)
      const under =
        hand && nodeUnder(paths, selection, toDoc(hand), NODE_REACH / zoom)
      onUnder(under?.kind ?? null)
      const found = under?.kind === "bare" ? under.node : null
      if (
        found?.objectId !== pointed?.objectId ||
        found?.index !== pointed?.index
      ) {
        pointed = found
        drawNodes()
      }
      const spot = under?.kind === "segment" ? under.at : null
      const mark = insert.current
      if (!mark) return
      mark.style.display = spot ? "" : "none"
      if (!spot) return
      const { x, y } = toCss(spot)
      mark.setAttribute("cx", `${x}`)
      mark.setAttribute("cy", `${y}`)
    }

    const unfollow = followPointer(canvas, (event) => {
      pressed = event.buttons !== 0
      drawInsert()
    })
    const stop = engine.observeVectorControls((objects) => {
      paths = objects
      drawNodes()
      drawInsert()
    })
    return () => {
      stop()
      unfollow()
      onUnder(null)
    }
  }, [engine, canvas, at, toCss, toDoc, zoom, selection, onUnder])

  return (
    <svg
      aria-hidden
      data-testid="path-nodes"
      className="pointer-events-none absolute inset-0 size-full overflow-visible stroke-ink"
    >
      <path ref={handles} className="fill-none" />
      <path ref={idle} data-testid="nodes-idle" className="fill-paper-raised" />
      <path ref={selected} data-testid="nodes-selected" className="fill-ink" />
      <path
        ref={bare}
        data-testid="node-bare"
        className="fill-paper-raised stroke-vermilion data-held:fill-ink"
      />
      <path ref={inkDots} className="fill-ink stroke-none" />
      <path ref={paperDots} className="fill-paper-raised stroke-none" />
      <circle
        ref={insert}
        r={4.25}
        strokeWidth={1.5}
        data-testid="node-insert"
        style={{ display: "none" }}
        className="fill-paper-raised stroke-vermilion"
      />
    </svg>
  )
}
