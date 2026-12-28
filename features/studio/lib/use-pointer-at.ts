import { type RefObject, useEffect, useRef } from "react"

export type Point = Readonly<{ x: number; y: number }>

/** A point on the screen in the canvas's backing pixels, as the pen's are. */
export function backingPoint(
  canvas: HTMLCanvasElement,
  { x, y }: Point
): Point {
  const bounds = canvas.getBoundingClientRect()
  return {
    x: ((x - bounds.left) * canvas.width) / (bounds.width || 1),
    y: ((y - bounds.top) * canvas.height) / (bounds.height || 1),
  }
}

/** A point on the screen in the canvas's CSS pixels, from its corner. */
export function overCanvas(
  canvas: HTMLCanvasElement,
  at: Point | null
): Point | null {
  if (!at) return null
  const bounds = canvas.getBoundingClientRect()
  return { x: at.x - bounds.left, y: at.y - bounds.top }
}

/**
 * Where the pointer last was over the canvas, in CSS px, or null once it has
 * left. Kept in a ref and not in state, as it moves several times a frame.
 *
 * A listener the caller adds to the canvas in an effect of its own hears of a
 * move after this has recorded it: on one element they run in the order they
 * were added.
 */
export function usePointerAt(
  canvas: HTMLCanvasElement | null
): RefObject<Point | null> {
  const at = useRef<Point | null>(null)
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
  return at
}
