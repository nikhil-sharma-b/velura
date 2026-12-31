"use client"

import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react"

import { IN_HAND, slideFrom } from "@/lib/motion"

import { dropAt, type LayerDrop, ROW_HEIGHT } from "./layer-drop"
import type { LayerRow } from "./layer-tree"

/** How far a pressed row is pulled before it lifts, in CSS pixels. */
const LIFT_AFTER = 4
/** How long a finger rests on a row before it can be pulled out of the list. */
export const HOLD_MS = 400
/** How far a resting finger may drift: past it, it scrolls the list. */
const HELD_STILL = 8
/** How long a lifted row is held over a closed group before it opens. */
const OPENS_AFTER_MS = 600
/** This near an end of the list, a lifted row scrolls it. */
const SCROLL_WITHIN = 28
const SCROLL_STEP = 6

/** The lifted row hangs under the pointer, clear of where it would land. */
const HANGS_BELOW = ROW_HEIGHT / 2

export type LayerDrag = Readonly<{
  id: string
  /** The top of the lifted row, from the top of the list as it is seen. */
  top: number
  drop: LayerDrop | null
}>

/**
 * Dragging a row of the layer sheet to where its layer should lie. Pointer
 * events rather than the browser's own drag, which would draw the row itself
 * and never lift one for a finger.
 *
 * A mouse or a pen lifts the row by pulling it. A finger scrolls the list that
 * way, so it holds the row still first. Escape puts the row back.
 *
 * `onHover` hears of a group that a row has been held over the middle of, to
 * open it.
 */
export function useLayerDrag(
  rows: readonly LayerRow[],
  onDrop: (id: string, drop: LayerDrop) => void,
  onHover: (groupId: string) => void
) {
  const list = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<LayerDrag | null>(null)
  const latest = useRef({ rows, onDrop, onHover })
  useEffect(() => {
    latest.current = { rows, onDrop, onHover }
  })
  /** Ends the press in hand, if there is one. */
  const letGo = useRef<(() => void) | null>(null)
  useEffect(() => () => letGo.current?.(), [])

  /** A finger has a row, so moving it no longer scrolls the list. */
  const holding = useRef(false)
  useEffect(() => {
    const element = list.current
    // Not React's, which can't refuse a scroll: it listens passively.
    const keep = (event: TouchEvent) => {
      if (holding.current && event.cancelable) event.preventDefault()
    }
    element?.addEventListener("touchmove", keep, { passive: false })
    return () => element?.removeEventListener("touchmove", keep)
  }, [])

  function onPointerDown(event: ReactPointerEvent<HTMLElement>, id: string) {
    // Control-click is the Mac's other right-click.
    if (!event.isPrimary || event.button !== 0 || event.ctrlKey) return
    letGo.current?.()
    const { pointerId, pointerType, clientX, clientY } = event
    const touch = pointerType === "touch"
    let lifted: LayerDrop | null | undefined
    let y = clientY
    let top = 0
    let frame = 0
    let over: string | null = null
    let opens = 0
    holding.current = false
    const hold = touch
      ? window.setTimeout(() => (holding.current = true), HOLD_MS)
      : 0

    const place = () => {
      const element = list.current
      if (!element) return
      const box = element.getBoundingClientRect()
      const above = y < box.top + SCROLL_WITHIN
      if (above || y > box.bottom - SCROLL_WITHIN) {
        const was = element.scrollTop
        element.scrollTop += above ? -SCROLL_STEP : SCROLL_STEP
        if (element.scrollTop !== was) {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(place)
        }
      }
      lifted = dropAt(latest.current.rows, id, y - box.top + element.scrollTop)
      const into = lifted?.into ?? null
      if (into !== over) {
        over = into
        window.clearTimeout(opens)
        if (into)
          opens = window.setTimeout(
            () => latest.current.onHover(into),
            OPENS_AFTER_MS
          )
      }
      top = Math.min(
        Math.max(y - box.top + HANGS_BELOW, 0),
        box.height - ROW_HEIGHT
      )
      setDrag({ id, top, drop: lifted })
    }

    const listeners = new AbortController()
    const { signal } = listeners
    const end = () => {
      listeners.abort()
      window.clearTimeout(hold)
      window.clearTimeout(opens)
      cancelAnimationFrame(frame)
      holding.current = false
      letGo.current = null
      setDrag(null)
      // Let go of, the row goes from there to where it lies, or will.
      const row = list.current?.querySelector<HTMLElement>("[data-dragging]")
      if (row) slideFrom(row, top + list.current!.scrollTop, IN_HAND)
    }
    letGo.current = end

    window.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== pointerId) return
        y = move.clientY
        if (lifted === undefined) {
          const pulled = Math.hypot(move.clientX - clientX, y - clientY)
          if (touch && !holding.current) {
            if (pulled > HELD_STILL) end()
            return
          }
          if (pulled <= LIFT_AFTER) return
        }
        place()
      },
      { signal }
    )
    window.addEventListener(
      "pointerup",
      (up) => {
        if (up.pointerId !== pointerId) return
        const drop = lifted
        end()
        if (drop === undefined) return
        // The click that ends a drag picks nothing.
        const swallow = (click: MouseEvent) => {
          click.stopPropagation()
          click.preventDefault()
        }
        window.addEventListener("click", swallow, { capture: true, once: true })
        window.setTimeout(
          () => window.removeEventListener("click", swallow, true),
          0
        )
        if (drop) latest.current.onDrop(id, drop)
      },
      { signal }
    )
    window.addEventListener(
      "pointercancel",
      (gone) => gone.pointerId === pointerId && end(),
      { signal }
    )
    window.addEventListener(
      "keydown",
      (key) => {
        if (key.key !== "Escape" || lifted === undefined) return
        // Before anything else that Escape would close.
        key.preventDefault()
        key.stopPropagation()
        end()
      },
      { capture: true, signal }
    )
  }

  return { list, drag, onPointerDown }
}
