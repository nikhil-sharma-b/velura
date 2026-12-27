"use client"

import { useEffect, useRef } from "react"

/** The ring gets no smaller than this, in CSS px, so it can always be found. */
const SMALLEST = 6
/** Wider than this, in CSS px, it has a dot where the stroke starts. */
const WANTS_DOT = 60

/**
 * The cursor of a tool with a tip: a ring as wide as its dab lands. It is an
 * element rather than a CSS cursor because browsers refuse a cursor image past
 * about a hundred pixels, and a large brush is larger than that.
 *
 * It follows the pointer on the screen, moved straight on the element rather
 * than through React, and never reaches the artwork. While the size is dragged
 * from the bottom edge the pointer is not over the canvas, so the ring stands
 * in the middle of it instead, whichever tool is being sized.
 */
export function SizeCursor({
  canvas,
  active,
  centred,
  radius,
  zoom,
}: {
  canvas: HTMLCanvasElement | null
  /** Whether a tool with a tip is in the hand, and would mark. */
  active: boolean
  /** The size is being set away from the canvas. */
  centred: boolean
  /** The dab's radius in document pixels. */
  radius: number
  /** Screen pixels per document pixel, in the canvas's own backing pixels. */
  zoom: number
}) {
  const ring = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  // Where the pointer last was over the canvas, kept across a change of size
  // so the ring is redrawn where it is rather than waiting for a move.
  const at = useRef<{ x: number; y: number } | null>(null)

  // Followed whatever the tool, so picking the sized one up by its key shows
  // the ring where the pointer already rests.
  useEffect(() => {
    if (!canvas) return
    const move = (event: PointerEvent) => {
      at.current = { x: event.clientX, y: event.clientY }
    }
    const leave = (event: PointerEvent) => {
      // A stroke that runs off the canvas still has the pointer captured.
      if (event.buttons === 0) at.current = null
    }
    // Entered without a move, as when a dialog over a resting pointer closes.
    canvas.addEventListener("pointerenter", move)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerdown", move)
    canvas.addEventListener("pointerleave", leave)
    return () => {
      canvas.removeEventListener("pointerenter", move)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerdown", move)
      canvas.removeEventListener("pointerleave", leave)
    }
  }, [canvas])

  useEffect(() => {
    const element = ring.current
    const middle = dot.current
    if (!canvas || !element || !middle || !(active || centred)) return
    let centre = { x: 0, y: 0 }
    let radiusOnScreen = 0
    // Measured as the canvas changes size, never as the pointer moves: a
    // stroke moves it several times a frame.
    let measured = false
    const measure = () => {
      const bounds = canvas.getBoundingClientRect()
      centre = {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      }
      // The view's zoom is in backing-store pixels; the ring is laid out in
      // CSS ones.
      const density = bounds.width > 0 ? canvas.width / bounds.width : 1
      const diameter = Math.max(SMALLEST, (radius * 2 * zoom) / density)
      radiusOnScreen = diameter / 2
      element.style.width = `${diameter}px`
      element.style.height = `${diameter}px`
      middle.hidden = diameter <= WANTS_DOT
      measured = true
    }
    const observer = new ResizeObserver(() => (measured = false))
    observer.observe(canvas)
    const place = () => {
      if (!measured) measure()
      const point = centred ? centre : at.current
      element.style.display = point ? "grid" : "none"
      if (point)
        element.style.transform = `translate(${point.x - radiusOnScreen}px, ${point.y - radiusOnScreen}px)`
    }
    // After the effect above has recorded where the pointer went: listeners
    // on one element run in the order they were added.
    place()
    canvas.addEventListener("pointerenter", place)
    canvas.addEventListener("pointermove", place)
    canvas.addEventListener("pointerdown", place)
    canvas.addEventListener("pointerleave", place)
    return () => {
      observer.disconnect()
      canvas.removeEventListener("pointerenter", place)
      canvas.removeEventListener("pointermove", place)
      canvas.removeEventListener("pointerdown", place)
      canvas.removeEventListener("pointerleave", place)
      element.style.display = "none"
    }
  }, [canvas, active, centred, radius, zoom])

  return (
    <div
      ref={ring}
      aria-hidden
      data-testid="size-cursor"
      // Ink and white rather than the theme's tokens: the art under it does
      // not change with the theme, and one of the two reads on any of it.
      className="pointer-events-none fixed top-0 left-0 hidden place-items-center rounded-full border border-[#1e1c19] outline outline-offset-1 outline-white/70"
    >
      <span
        ref={dot}
        className="size-1 rounded-full bg-[#1e1c19] outline outline-white/70"
      />
    </div>
  )
}
