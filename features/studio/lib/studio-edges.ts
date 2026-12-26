"use client"

import { useSyncExternalStore } from "react"

/**
 * The studio's four edges, where its tools live (app redesign 02). Each is out
 * of sight until the pen rests by it, unless it is pinned open, which is kept
 * on this device: how much screen the tools may take depends on the screen.
 */

export const EDGES = ["left", "top", "right", "bottom"] as const

export type Edge = (typeof EDGES)[number]

const STORAGE_KEY = "velura.edges"

const listeners = new Set<() => void>()

const NONE: readonly Edge[] = []

/**
 * What was last read, beside the text it was read from: the same list for the
 * same text, as a store's snapshot has to be. Where storage refuses a pin,
 * the list alone changes, so the pin still holds until the page goes.
 */
let last: { stored: string | null; pinned: readonly Edge[] } = {
  stored: null,
  pinned: NONE,
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return last.stored
  }
}

function parse(stored: string | null): readonly Edge[] {
  try {
    const edges: unknown = JSON.parse(stored ?? "[]")
    if (!Array.isArray(edges)) return NONE
    return EDGES.filter((edge) => edges.includes(edge))
  } catch {
    return NONE
  }
}

/** The edges pinned open on this device. */
export function readPinnedEdges(): readonly Edge[] {
  const stored = readStored()
  if (stored !== last.stored) last = { stored, pinned: parse(stored) }
  return last.pinned
}

/** Pins an edge open, or lets it hide again, on this device. */
export function pinEdge(edge: Edge, pinned: boolean) {
  const before = readPinnedEdges()
  const next = EDGES.filter((each) =>
    each === edge ? pinned : before.includes(each)
  )
  const stored = JSON.stringify(next)
  try {
    localStorage.setItem(STORAGE_KEY, stored)
    last = { stored, pinned: next }
  } catch {
    last = { stored: last.stored, pinned: next }
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab's pin arrives as a storage event; this tab's own notify
  // directly, since the event never fires in the tab that wrote.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** The pinned edges, kept current as they change here or in another tab. */
export function usePinnedEdges(): readonly Edge[] {
  return useSyncExternalStore(subscribe, readPinnedEdges, () => NONE)
}

/** How deep the strip is where the pen rests to reveal an edge, in CSS px. */
const STRIP = 24

/** How far in from its edge each veil reaches, in CSS px. */
export const VEIL_REACH: Readonly<Record<Edge, number>> = {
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

/** The edges whose veils reach as far as a point. */
export function edgesWithin(
  point: Point,
  studio: Box,
  inset = 0
): readonly Edge[] {
  const depth = depths(point, studio, inset)
  return EDGES.filter((edge) => depth[edge] < VEIL_REACH[edge])
}
