"use client"

import { createAccountPreference } from "@/features/commands/lib/account-preference"

/**
 * The studio's four edges, where its tools live (app redesign 02). Each is out
 * of sight until the pen rests by it, unless it is pinned open: by its pin, or
 * by its switch in Settings, which are one setting (32). It is kept on this
 * device and with the account.
 */

export const EDGES = ["left", "top", "right", "bottom"] as const

export type Edge = (typeof EDGES)[number]

/** The edges among whatever is given, each once and in their own order. */
export const edgesAmong = (list: readonly unknown[]): readonly Edge[] =>
  EDGES.filter((edge) => list.includes(edge))

export const edgePreference = createAccountPreference<readonly Edge[]>({
  key: "velura.edges",
  parse(stored) {
    try {
      const edges: unknown = JSON.parse(stored ?? "[]")
      return Array.isArray(edges) ? edgesAmong(edges) : []
    } catch {
      return []
    }
  },
  // None is a choice too, where another device has some.
  format: (edges) => JSON.stringify(edges),
})

/** The edges pinned open. */
export const readPinnedEdges = edgePreference.read

/** Pins an edge open, or lets it hide again. */
export function pinEdge(edge: Edge, pinned: boolean) {
  const before = readPinnedEdges()
  edgePreference.write(
    EDGES.filter((each) => (each === edge ? pinned : before.includes(each)))
  )
}

/** The pinned edges, kept current as they change here or in another tab. */
export const usePinnedEdges = edgePreference.use

/** How deep the strip is where the pen rests to reveal an edge, in CSS px. */
const STRIP = 24

/** How far in from its edge each veil reaches, in CSS px. */
export const VEIL_REACH: Readonly<Record<Edge, number>> = {
  left: 360,
  top: 240,
  right: 340,
  bottom: 260,
}

/**
 * How far in the pointer may go before a revealed edge hides, in CSS px: short
 * of the veil's end, the last of which is too faint to be by the tools.
 */
const NEAR: Readonly<Record<Edge, number>> = {
  left: 220,
  top: 120,
  right: 200,
  bottom: 140,
}

type Point = Readonly<{ x: number; y: number }>
type Box = Readonly<Record<Edge, number>>

/**
 * How far a point is inside each edge of the studio. `inset` is what the
 * rulers take off the top and left; a point on one is outside, so negative.
 */
const depths = (point: Point, studio: Box, inset: number) => ({
  left: point.x - studio.left - inset,
  top: point.y - studio.top - inset,
  right: studio.right - point.x,
  bottom: studio.bottom - point.y,
})

/** The edge whose strip a point is in: the nearer one, in a corner. */
export function stripAt(point: Point, studio: Box, inset = 0): Edge | null {
  const depth = depths(point, studio, inset)
  const nearest = EDGES.reduce((a, b) => (depth[b] < depth[a] ? b : a))
  return depth[nearest] < STRIP ? nearest : null
}

/** The edges a point is near enough to for their tools to stay. */
export function edgesWithin(
  point: Point,
  studio: Box,
  inset = 0
): readonly Edge[] {
  const depth = depths(point, studio, inset)
  return EDGES.filter((edge) => depth[edge] < NEAR[edge])
}
