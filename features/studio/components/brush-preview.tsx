"use client"

import { useEffect, useRef, useState } from "react"

import type { Brush } from "@/engine/brush/brush"
import type { VectorBrush } from "@/engine/brush/vector-brush"
import { GRAIN_CUT } from "@/engine/shaders/grain"
import { usePageTheme } from "@/hooks/use-page-theme"
import { cn } from "@/lib/utils"

import { adjustHsl, type PreviewBox, previewStroke } from "../lib/brush-preview"
import { previewVectorStroke } from "../lib/vector-brush-preview"

/**
 * What a brush whose colour moves is previewed in. The panel's ink is a grey,
 * and a hue shifted on grey is still grey: jitter needs a colour to show on.
 */
const TINT_BASE = [0.2, 0.45, 0.85] as const

/** Where a brush is one of many: on a library card, or in a picker's row. */
type Place = "card" | "row"

/**
 * Thumbnails drawn once per brush, place, box, density and ink colour. Keyed
 * weakly on the brush object: built-ins are frozen constants and a saved brush
 * keeps its object until its row changes, so a changed brush is a new key and a
 * dropped one is collected. This is what lets a library of 60+ rows scroll, and
 * re-open, without laying out every stroke again.
 */
const thumbnails: Record<
  Place,
  WeakMap<Brush | VectorBrush, Map<string, HTMLCanvasElement>>
> = { card: new WeakMap(), row: new WeakMap() }

/** The stroke that stands in for one not drawn yet, in the box of each place. */
const PLACEHOLDERS = {
  sheet: {
    viewBox: "0 0 288 72",
    path: "M24 46C70 14 118 14 144 36S220 58 264 26",
    width: 6,
  },
  card: {
    viewBox: "0 0 144 36",
    path: "M10 22C34 8 58 8 72 18S112 28 134 14",
    width: 6,
  },
  row: {
    viewBox: "0 0 96 24",
    path: "M7 15C23 5 39 5 48 12S75 19 89 9",
    width: 4,
  },
} as const satisfies Record<Place | "sheet", unknown>

/** How the drawn stroke takes the still one's place. */
const FADE = "transition-opacity duration-tooltip ease-appear"

/** Draws a paint brush's stroke across `box`, onto a clear canvas. */
function drawPaintStroke(
  ink: CanvasRenderingContext2D,
  brush: Brush,
  box: PreviewBox,
  density: number,
  foreground: string
) {
  const preview = previewStroke(brush, box)
  ink.globalAlpha = preview.opacity
  // The stroke goes down as one layer and is composited once, which is
  // what stroke opacity means (D27): dabs drawn straight onto the canvas
  // at stroke opacity would darken wherever they overlap.
  const buffer = document.createElement("canvas")
  buffer.width = ink.canvas.width
  buffer.height = ink.canvas.height
  const layer = buffer.getContext("2d")
  if (!layer) return
  layer.setTransform(density, 0, 0, density, 0, 0)
  layer.fillStyle = foreground
  // Coverage takes the maximum, buildup accumulates — the same choice the
  // stroke buffer makes, in the nearest 2D equivalent each has.
  layer.globalCompositeOperation =
    preview.accumulation === "coverage" ? "lighten" : "source-over"
  // Grain is a surface, not a dab, and this canvas has no paper texture to
  // sample. What it can say honestly is how much of the mark the paper
  // takes away: the shader raises a threshold of `depth * GRAIN_CUT` that
  // the tooth has to clear, so a deeply grained brush reads here as the
  // thinner mark it becomes there — without pretending to show the tooth.
  const bite = 1 - preview.grainDepth * GRAIN_CUT
  for (const dab of preview.dabs) {
    layer.globalAlpha = Math.max(0, Math.min(1, dab.opacity * bite))
    if (preview.tinted) {
      const [r, g, b] = adjustHsl(
        TINT_BASE,
        dab.hue,
        dab.saturation,
        dab.lightness
      ).map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255))
      layer.fillStyle = `rgb(${r} ${g} ${b})`
    }
    layer.save()
    layer.translate(dab.x, dab.y)
    layer.rotate(dab.angle * Math.PI * 2)
    layer.scale(1, dab.roundness)
    layer.beginPath()
    layer.arc(0, 0, Math.max(0.25, dab.radius), 0, Math.PI * 2)
    layer.fill()
    layer.restore()
  }
  ink.drawImage(buffer, 0, 0, box.width, box.height)
}

/** Draws a vector brush's stroke across `box`, onto a clear canvas. */
function drawVectorStroke(
  ink: CanvasRenderingContext2D,
  brush: VectorBrush,
  box: PreviewBox,
  foreground: string
) {
  const { triangles, opacity } = previewVectorStroke(brush, box)
  ink.globalAlpha = opacity
  ink.fillStyle = foreground
  // One path, so that the edges two triangles share leave no seam.
  ink.beginPath()
  for (let i = 0; i < triangles.length; i += 6) {
    ink.moveTo(triangles[i], triangles[i + 1])
    ink.lineTo(triangles[i + 2], triangles[i + 3])
    ink.lineTo(triangles[i + 4], triangles[i + 5])
    ink.closePath()
  }
  ink.fill("nonzero")
}

/**
 * The stroke a brush draws: live in the brush editor (D32), and what each
 * brush is told by on the bottom edge and in the lists it is picked from.
 *
 * A 2D canvas, deliberately. The stroke it draws is computed by
 * `previewStroke` from the dynamics graph, so what the artist watches change
 * under a slider is the same evaluation the engine will run per dab, and a
 * vector brush's is the outline the engine would fill — but it
 * costs no GPU work, holds no device, and cannot be disturbed by, or disturb,
 * the document being painted. Being a picture of the parameters rather than a
 * second renderer is what makes it honest about its own limits: the tip
 * texture and the paper's bite belong to the canvas.
 */
export function BrushPreview({
  brush,
  className,
  place,
  waiting,
}: {
  brush: Brush | VectorBrush
  className?: string
  /**
   * For a list too long to draw at one go without holding up the press that
   * opened it. The stroke is drawn once it comes into sight, over a still one
   * that holds its place, and kept for the next time. The list says when the
   * still one is on the current brush or under the hand, by `--placeholder`.
   */
  place?: Place
  /**
   * For the brush editor, whose brush may have a texture still to come: a
   * still stroke holds the place until this is false. Left out where nothing
   * is ever waited for.
   */
  waiting?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // One drawn before is only copied, which leaves nothing to wait for.
  const [drawn, setDrawn] = useState(
    () => !place || thumbnails[place].has(brush)
  )
  // The ink is the text colour, read as the stroke is drawn; a theme change
  // swaps it, so it redraws rather than leave a light stroke on a light panel.
  const theme = usePageTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const kept = place && thumbnails[place]
    const draw = () => {
      const bounds = canvas.getBoundingClientRect()
      const box = {
        width: Math.max(1, Math.round(bounds.width)),
        height: Math.max(1, Math.round(bounds.height)),
      }
      const density = window.devicePixelRatio || 1
      canvas.width = Math.round(box.width * density)
      canvas.height = Math.round(box.height * density)
      const ink = canvas.getContext("2d")
      if (!ink) return
      ink.setTransform(density, 0, 0, density, 0, 0)
      ink.clearRect(0, 0, box.width, box.height)
      const foreground = getComputedStyle(canvas).color
      const key = `${canvas.width}x${canvas.height}:${density}:${foreground}`
      const hit = kept?.get(brush)?.get(key)
      if (hit) {
        ink.setTransform(1, 0, 0, 1, 0, 0)
        ink.drawImage(hit, 0, 0)
        return
      }
      if ("kind" in brush) drawVectorStroke(ink, brush, box, foreground)
      else drawPaintStroke(ink, brush, box, density, foreground)
      if (kept) {
        // The finished picture, stroke opacity included, so a hit is one copy.
        const snapshot = document.createElement("canvas")
        snapshot.width = canvas.width
        snapshot.height = canvas.height
        snapshot.getContext("2d")?.drawImage(canvas, 0, 0)
        const sizes = kept.get(brush) ?? new Map()
        sizes.set(key, snapshot)
        kept.set(brush, sizes)
      }
    }
    // The box is what the stroke is laid out in, so a panel that resizes
    // redraws rather than stretching a stale picture.
    const resized = new ResizeObserver(draw)
    const start = () => {
      draw()
      setDrawn(true)
      resized.observe(canvas)
    }
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return
      seen.disconnect()
      start()
    })
    if (place) seen.observe(canvas)
    else start()
    return () => {
      seen.disconnect()
      resized.disconnect()
    }
  }, [brush, place, theme])

  const alone = !place && waiting === undefined
  const shown = drawn && !waiting
  // Going back to the still one, as the editor does for the next brush, is at
  // once: the last brush's stroke would be seen going under the next one's name.
  const fade = (place || shown) && FADE
  const canvas = (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Brush preview stroke"
      data-testid="brush-preview"
      className={
        alone
          ? className
          : cn("relative size-full", fade, !shown && "opacity-0")
      }
    />
  )
  if (alone) return canvas
  const { viewBox, path, width } = PLACEHOLDERS[place ?? "sheet"]
  return (
    <span className={cn("relative block", className)}>
      {/* As wide as the box is, however wide that is, and no thicker for it. */}
      <svg
        aria-hidden
        data-testid="brush-placeholder"
        viewBox={viewBox}
        preserveAspectRatio="none"
        className={cn(
          "absolute inset-0 size-full fill-none stroke-(--placeholder,var(--brush-preview))",
          fade,
          shown && "opacity-0"
        )}
      >
        <path
          d={path}
          strokeWidth={width}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {canvas}
    </span>
  )
}
