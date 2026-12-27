"use client"

import { useCallback, useEffect, useRef } from "react"

import type { Engine } from "@/engine"

import type { Eyedropper } from "../lib/use-eyedropper"
import { backingPoint, type Point, usePointerAt } from "../lib/use-pointer-at"

/** Across, in CSS px. */
const LENS = 72
/** What the hex takes under the lens: 8 clear of it, and its own 24. */
const PILL = 32
/** Half as wide as the hex gets, and a little clear of the window's side. */
const PILL_REACH = 44
/** How long the loupe stays where a pen or finger left the canvas. */
const LIFTED_MS = 500

/**
 * The eyedropper's cursor (app redesign 05): a ring round the point it reads,
 * the colour there in its upper half over the one in the hand, and its hex
 * below. Picked, both halves are the new colour for a moment.
 *
 * It follows the pointer on the screen, moved straight on the element rather
 * than through React, and never reaches the artwork.
 */
export function EyedropperLoupe({
  engine,
  canvas,
  eyedropper: { over, picked },
  hex,
}: {
  engine: Pick<Engine, "peekColor">
  canvas: HTMLCanvasElement | null
  eyedropper: Pick<Eyedropper, "over" | "picked">
  /** The colour in the hand. */
  hex: string
}) {
  const loupe = useRef<HTMLDivElement>(null)
  const sampled = useRef<HTMLSpanElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const at = usePointerAt(canvas)
  /** The point it is about, which stays when a pen or finger lifts. */
  const about = useRef<Point | null>(null)

  /** Shows it with a colour to say, and not before there is one. */
  const say = useCallback((colour: string) => {
    if (!about.current || !loupe.current || !sampled.current || !pill.current)
      return
    sampled.current.style.backgroundColor = colour
    pill.current.textContent = colour.toUpperCase()
    loupe.current.style.display = "block"
  }, [])

  useEffect(() => {
    const element = loupe.current
    if (!canvas || !element || !over) return
    let done = false
    let reading = false
    let moved = false
    let lifted: number | undefined

    // One read at a time, and then one more for wherever the pointer has got
    // to: a frame is drawn for each (see `peekColor`).
    const read = async () => {
      moved = true
      if (reading) return
      reading = true
      while (moved && !done) {
        moved = false
        if (!about.current) break
        const { x, y } = backingPoint(canvas, about.current)
        const found = await engine.peekColor(x, y).catch(() => null)
        if (!done && found) say(found)
      }
      reading = false
    }

    const place = () => {
      window.clearTimeout(lifted)
      const point = at.current
      about.current = point
      if (!point) return
      element.style.transform = `translate(${point.x - LENS / 2}px, ${point.y - LENS / 2}px)`
      const { innerWidth, innerHeight } = window
      element.toggleAttribute(
        "data-over",
        point.y + LENS / 2 + PILL > innerHeight
      )
      const clear = Math.min(
        Math.max(point.x, PILL_REACH),
        innerWidth - PILL_REACH
      )
      element.style.setProperty("--pill-shift", `${clear - point.x}px`)
      void read()
    }
    const leave = (event: PointerEvent) => {
      const hide = () => {
        about.current = null
        element.style.display = "none"
      }
      if (event.pointerType === "mouse") hide()
      // It leaves as it lifts, which is when it picks.
      else lifted = window.setTimeout(hide, LIFTED_MS)
    }

    element.style.display = "none"
    place()
    canvas.addEventListener("pointerenter", place)
    canvas.addEventListener("pointermove", place)
    canvas.addEventListener("pointerdown", place)
    canvas.addEventListener("pointerleave", leave)
    return () => {
      done = true
      window.clearTimeout(lifted)
      canvas.removeEventListener("pointerenter", place)
      canvas.removeEventListener("pointermove", place)
      canvas.removeEventListener("pointerdown", place)
      canvas.removeEventListener("pointerleave", leave)
    }
  }, [engine, canvas, at, over, say])

  // What was picked, and not the last point looked at on the way to it.
  useEffect(() => {
    if (picked?.hex) say(picked.hex)
  }, [picked, say])

  return (
    <div
      ref={loupe}
      aria-hidden
      data-testid="eyedropper-loupe"
      data-shown={over || picked !== null || undefined}
      // Its own colours rather than the theme's tokens: the art under it does
      // not change with the theme.
      className="group/loupe pointer-events-none fixed top-0 left-0 hidden opacity-0 transition-opacity duration-tooltip data-shown:opacity-100"
    >
      <div
        data-testid="loupe-lens"
        className="relative size-18 rounded-full shadow-[0_2px_8px_rgb(30_28_25/0.25)]"
      >
        {/* Open in the middle, so the point it reads is never covered. */}
        <div className="absolute inset-0 overflow-hidden rounded-full mask-[radial-gradient(circle,transparent_13.5px,black_14px)]">
          <span
            ref={sampled}
            data-testid="loupe-sampled"
            className="absolute inset-x-0 top-0 h-1/2"
          />
          <span
            data-testid="loupe-current"
            className="absolute inset-x-0 bottom-0 h-1/2"
            style={{ backgroundColor: hex }}
          />
        </div>
        <span className="absolute inset-0 rounded-full border-4 border-[#fbf9f4]" />
        <span className="absolute inset-5.5 rounded-full border-2 border-[#fbf9f4]" />
        <span className="absolute inset-8.5 rounded-full bg-[#1e1c19] outline outline-[#fbf9f4]" />
      </div>
      <span
        ref={pill}
        className="absolute top-full left-1/2 mt-2 flex h-6 -translate-x-1/2 items-center rounded-full bg-[#1e1c19]/90 px-2.5 text-meta text-[#f4f0e8] tabular-nums group-data-over/loupe:top-auto group-data-over/loupe:bottom-full group-data-over/loupe:mt-0 group-data-over/loupe:mb-2"
        style={{ marginLeft: "var(--pill-shift, 0px)" }}
      />
    </div>
  )
}
