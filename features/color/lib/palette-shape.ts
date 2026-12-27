"use client"

import { useEffect, useState } from "react"

import { MAX_PALETTE_COLORS } from "@/convex/lib/palette"

import type { PaletteState } from "./palette-store"

const STORAGE_KEY = "velura.palette-shape"

/** The recent colours that fit in one row. More of them are kept than that. */
export const RECENT_SHOWN = 8

/** The slice of `Storage` this needs, so a test can stand one up. */
type KeyValueStorage = Pick<Storage, "getItem" | "setItem">

/** How many colours stand where, and nothing of what they are. */
export type PaletteShape = Readonly<{
  recent: number
  /** How many colours each palette holds, in their order. */
  palettes: readonly number[]
}>

/** What is drawn on a first visit, with nothing to go by. */
export const FIRST_SHAPE: PaletteShape = { recent: RECENT_SHOWN, palettes: [5] }

/**
 * The palettes as they were last read in this browser. The picker holds their
 * places in that shape until they are read again, and so does not change
 * height when they land.
 */
export function readShape(storage: KeyValueStorage): PaletteShape {
  try {
    const kept: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null")
    const { recent, palettes } = (kept ?? {}) as Partial<PaletteShape>
    if (
      !isCount(recent, RECENT_SHOWN) ||
      !Array.isArray(palettes) ||
      !palettes.every((colors) => isCount(colors, MAX_PALETTE_COLORS))
    )
      return FIRST_SHAPE
    return { recent, palettes }
  } catch {
    return FIRST_SHAPE
  }
}

const isCount = (value: unknown, most: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= most

export function keepShape(storage: KeyValueStorage, state: PaletteState) {
  if (!state.loaded) return
  const shape: PaletteShape = {
    recent: Math.min(state.recent.length, RECENT_SHOWN),
    palettes: state.palettes.map(({ colors }) => colors.length),
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(shape))
  } catch {
    // Refused, it costs the next visit a picker that grows as they land.
  }
}

/**
 * Keeps the shape of every read, for the next visit to start from. For a store
 * whose reads take time: one kept in this browser is never waited for, and
 * would only put its own shape over the account's.
 */
export function useKeepShape(state: PaletteState) {
  useEffect(() => keepShape(localStorage, state), [state])
}

/** The shape to hold places in, as it was when the picker opened. */
export function useShape(): PaletteShape {
  const [shape] = useState(() => readShape(localStorage))
  return shape
}
