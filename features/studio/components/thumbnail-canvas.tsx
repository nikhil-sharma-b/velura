"use client"

import { useLayoutEffect, useRef } from "react"

import type { Engine } from "@/engine"

/**
 * A canvas the engine draws one layer, group or mask into. The engine decides
 * when it is redrawn — never while a stroke is in flight — so React
 * re-rendering around it costs no pixels.
 */
export function ThumbnailCanvas({
  engine,
  id,
  edge,
  className,
  onDrawn,
}: {
  engine: Pick<Engine, "attachThumbnail">
  id: string
  edge: number
  className?: string
  /** Must be stable, such as a state setter: a new one reattaches the canvas. */
  onDrawn?(drawn: { empty: boolean }): void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // Before the first paint, as the engine draws at once where it can: a tile
  // that waits for its picture is only for when it can't.
  useLayoutEffect(() => {
    const element = canvas.current
    if (!element) return
    const density = Math.min(2, window.devicePixelRatio || 1)
    element.width = element.height = Math.round(edge * density)
    return engine.attachThumbnail(id, element, onDrawn)
  }, [engine, id, edge, onDrawn])
  return (
    <canvas
      ref={canvas}
      aria-hidden
      style={{ width: edge, height: edge }}
      className={className}
    />
  )
}
