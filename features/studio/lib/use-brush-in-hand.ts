"use client"

import { useCallback, useMemo, useRef, useState } from "react"

import { type Engine, INITIAL_SNAPSHOT } from "@/engine"
import type { Brush } from "@/engine/brush/brush"

import { brushCommand } from "./brush-draft"

/** The textures a brush names, which the engine has to hold to paint with it. */
export function texturesOf(brush: Brush): string[] {
  return [brush.shape.tipTextureId, brush.grain?.textureId].filter(
    (id): id is string => !!id
  )
}

export type BrushInHand = Readonly<{
  /**
   * The brush as it was last saved. The engine holds the *working* brush, so
   * an edit paints immediately, and this is what it is measured against:
   * nothing the artist tries is kept until they say so.
   */
  saved: Brush
  setSaved(brush: Brush): void
  /**
   * The brush asked for, while the engine waits for its textures. It paints
   * with the one before until then, so the editor would otherwise open on a
   * brush the artist has just put down.
   */
  coming: Brush | null
  /** The brush in the hand as of now, or the one on its way there. */
  current(): Brush
  /** The next state of that brush. Rejects if the engine cannot take it. */
  change(next: Brush): Promise<unknown>
  /** Another brush, as it was saved. Rejects if the engine cannot take it. */
  pickUp(next: Brush): Promise<unknown>
}>

/** The working brush of the studio, the one it was, and the one it will be. */
export function useBrushInHand(
  engine: Pick<Engine, "dispatch" | "getSnapshot"> | null
): BrushInHand {
  // The engine starts from the brush the initial snapshot describes, so an
  // unsaved session is measured against that one.
  const [saved, setMeasure] = useState<Brush>(INITIAL_SNAPSHOT.brush)
  /** What the brush the engine has was saved as, to go back to. */
  const settled = useRef(saved)
  const [coming, setComing] = useState<Brush | null>(null)
  /** The same, readable between one change and the next render. */
  const latest = useRef<Brush | null>(null)

  const setSaved = useCallback((next: Brush) => {
    settled.current = next
    setMeasure(next)
  }, [])

  const current = useCallback(
    () =>
      latest.current ?? engine?.getSnapshot().brush ?? INITIAL_SNAPSHOT.brush,
    [engine]
  )
  const change = useCallback(
    async (next: Brush) => {
      if (!engine) return
      const held = engine.getSnapshot().textures
      // The engine takes brushes in the order they are asked for, so whatever
      // comes after one that waits is waited for as well.
      const waits =
        latest.current !== null ||
        texturesOf(next).some((id) => !held.includes(id))
      const show = (brush: Brush | null) => {
        latest.current = brush
        setComing(brush)
      }
      if (waits) show(next)
      try {
        await engine.dispatch(brushCommand(next))
      } finally {
        if (latest.current === next) show(null)
      }
    },
    [engine]
  )
  const pickUp = useCallback(
    async (next: Brush) => {
      setMeasure(next)
      try {
        await change(next)
        settled.current = next
      } catch (error) {
        // The one before is still in the hand.
        const before = settled.current
        setMeasure((was) => (was === next ? before : was))
        throw error
      }
    },
    [change]
  )
  return useMemo(
    () => ({ saved, setSaved, coming, current, change, pickUp }),
    [saved, setSaved, coming, current, change, pickUp]
  )
}
