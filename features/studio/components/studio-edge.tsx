"use client"

import { PushPinIcon } from "@phosphor-icons/react"
import type { ComponentProps, CSSProperties, ReactNode } from "react"

import { cn } from "@/lib/utils"

import { type Edge, VEIL_REACH } from "../lib/studio-edges"
import type { StudioEdges } from "../lib/use-studio-edges"
import { IconButton } from "./icon-button"

/** Which side of a control its tooltip opens on: in from the edge. */
const INWARD = {
  left: "right",
  top: "bottom",
  right: "left",
  bottom: "top",
} as const satisfies Record<Edge, Edge>

/** The rulers lie along the first two, which begin where those end. */
const PLACE: Record<Edge, string> = {
  left: "inset-y-0 left-(--rulers)",
  top: "inset-x-0 top-(--rulers)",
  right: "inset-y-0 right-0",
  bottom: "inset-x-0 bottom-0",
}

/** Which way the paper thins out, and spreads as it comes: in from the edge. */
const VEIL: Record<Edge, string> = {
  left: "origin-left [--edge-spread:0.6_1] [--veil-to:right]",
  top: "origin-top [--edge-spread:1_0.6] [--veil-to:bottom]",
  right: "origin-right [--edge-spread:0.6_1] [--veil-to:left]",
  bottom: "origin-bottom [--edge-spread:1_0.6] [--veil-to:top]",
}

/** Where the tools slide in from: 8px further out. */
const SLIDE: Record<Edge, string> = {
  left: "-8px 0",
  top: "0 -8px",
  right: "8px 0",
  bottom: "0 8px",
}

/** How far behind the paper they come. */
const LAG = "40ms"

const NAME: Record<Edge, string> = {
  left: "Tools",
  top: "Document",
  right: "Layer thumbnails",
  bottom: "Brush, colour and zoom",
}

/**
 * The paper an edge's tools are read against, fading out toward the painting.
 * Drawn apart from the tools, so that no edge's veil lies over another's.
 */
export function EdgeVeil({
  edge,
  edges,
}: {
  edge: Edge
  edges: Pick<StudioEdges, "shown" | "cut">
}) {
  const deep = edge === "left" || edge === "right" ? "width" : "height"
  return (
    <div
      data-shown={edges.shown[edge] || undefined}
      data-cut={edges.cut || undefined}
      style={{ [deep]: VEIL_REACH[edge] }}
      className={cn(
        "pointer-events-none absolute edge-fade edge-veil",
        // Light tools need more behind them than dark ones do.
        "in-data-[paper=dark]:[--veil-hold:15%]",
        PLACE[edge],
        VEIL[edge]
      )}
    />
  )
}

/**
 * What an edge's tools look like while they do nothing, on what holds them. A
 * pin that is not in use is no fainter than the rest.
 */
const EDGE_OFF =
  "*:opacity-30 *:motion-safe:transition-opacity [&_[data-pinned=false]]:opacity-100"

/**
 * What of an edge comes and goes, in an edge that has something that stays:
 * that one is an edge of `parts`, and each part that hides is one of these.
 */
export function EdgeFade({
  edge,
  edges,
  className,
  ...props
}: ComponentProps<"div"> & {
  edge: Edge
  edges: Pick<StudioEdges, "shown" | "cut">
}) {
  return (
    <div
      data-fades
      data-shown={edges.shown[edge] || undefined}
      data-cut={edges.cut || undefined}
      className={cn("edge-fade", className)}
      {...props}
    />
  )
}

/**
 * One edge of the studio. Only its controls take the pointer, and only while
 * it shows, so a stroke started between them paints on the canvas. Hidden, it
 * is still laid out: Tab reaches its controls, and reaching one shows it.
 *
 * A panel that opens inside an edge takes the pointer whole by carrying
 * `data-takes-pointer`. An edge with something lying over it is `covered`:
 * out of reach of Tab too, which would take the focus where it can't be seen.
 * What it holds goes out of sight itself: see `UNCOVERED`.
 * One that is `off` is there to be seen, dimmed, and does nothing. One of
 * `parts` does not fade as a whole: see `EdgeFade`.
 */
export function StudioEdge({
  edge,
  edges,
  covered = false,
  off = false,
  parts = false,
  children,
}: {
  edge: Edge
  edges: StudioEdges
  covered?: boolean
  off?: boolean
  parts?: boolean
  children: ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={NAME[edge]}
      data-testid={`edge-${edge}`}
      data-edge={edge}
      data-shown={edges.shown[edge] || undefined}
      data-cut={edges.cut || undefined}
      inert={covered || off}
      style={
        { "--edge-slide": SLIDE[edge], "--edge-lag": LAG } as CSSProperties
      }
      className={cn(
        "edge-controls absolute",
        !parts && "edge-fade",
        off && EDGE_OFF,
        PLACE[edge]
      )}
    >
      {children}
    </div>
  )
}

/**
 * For the part of an edge that a panel lies over, `data-covered` for as long as
 * it does: it goes as the panel comes, and comes back as the panel fades.
 */
export const UNCOVERED =
  "animate-in fade-in-0 animation-duration-(--transition-duration-popover-in) ease-appear data-covered:animate-covered"

/** Keeps an edge open, or lets it hide again. */
export function EdgePin({
  edge,
  edges,
  className,
}: {
  edge: Edge
  edges: Pick<StudioEdges, "pinned" | "togglePin">
  className?: string
}) {
  const pinned = edges.pinned[edge]
  const label = pinned ? "Unpin tools" : "Pin tools"
  return (
    <IconButton
      label={label}
      // Each edge has one, and only the eye can tell which is which.
      aria-label={`${label} on the ${edge} edge`}
      side={INWARD[edge]}
      size="icon-xs"
      data-pinned={pinned}
      onClick={() => edges.togglePin(edge)}
      className={cn(
        "rounded-full",
        !pinned && "opacity-60 hover:opacity-100 focus-visible:opacity-100",
        className
      )}
    >
      <PushPinIcon
        weight={pinned ? "fill" : "light"}
        className={pinned ? "fill-vermilion" : undefined}
      />
    </IconButton>
  )
}
