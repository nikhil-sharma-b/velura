"use client"

import { useEffect, useRef } from "react"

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
  onEmpty,
}: {
  engine: Pick<Engine, "attachThumbnail">
  id: string
  edge: number
  className?: string
  /** Must be stable, such as a state setter: a new one reattaches the canvas. */
  onEmpty?(empty: boolean): void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const density = Math.min(2, window.devicePixelRatio || 1)
    element.width = element.height = Math.round(edge * density)
    return engine.attachThumbnail(id, element, (drawn) =>
      onEmpty?.(drawn.empty)
    )
  }, [engine, id, edge, onEmpty])
  return (
    <canvas
      ref={canvas}
      aria-hidden
      style={{ width: edge, height: edge }}
      className={className}
    />
  )
}
