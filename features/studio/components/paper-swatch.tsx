"use client"

import { type ComponentProps, useEffect, useRef } from "react"

import type { Paper } from "@/engine/doc/paper"
// From the module itself, as the library shows papers without the engine.
import { paperSwatch } from "@/engine/gpu/paper"

export const PAPER_LABELS: Record<Paper, string> = {
  "hot-press": "Hot press",
  "cold-press": "Cold press",
  rough: "Rough",
}

/**
 * The paper in shade at the foot of a valley, and lit at the top of a peak:
 * on the document's card, and lighter in the dialog that makes one (12i).
 */
const TONES = {
  card: { valley: [162, 154, 145], peak: [213, 205, 196] },
  dialog: { valley: [175, 167, 158], peak: [226, 218, 209] },
}
type Tone = keyof typeof TONES

/** The paper's own grain, a document pixel a texel. */
function swatchOf(
  paper: Paper,
  width: number,
  height: number,
  { valley, peak }: (typeof TONES)[Tone]
): ImageData {
  const side = Math.max(width, height)
  const heights = paperSwatch(paper, side)
  const image = new ImageData(width, height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      const lit = heights[y * side + x] / 255
      for (let channel = 0; channel < 3; channel++)
        image.data[at + channel] =
          valley[channel] + (peak[channel] - valley[channel]) * lit
      image.data[at + 3] = 255
    }
  return image
}

/**
 * A piece of a paper, `width` by `height` CSS pixels and twice that in paper.
 */
export function PaperSwatch({
  paper,
  width,
  height,
  tone = "card",
  ...props
}: Omit<ComponentProps<"canvas">, "width" | "height"> & {
  paper: Paper
  width: number
  height: number
  tone?: Tone
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    canvas.current
      ?.getContext("2d")
      ?.putImageData(swatchOf(paper, width * 2, height * 2, TONES[tone]), 0, 0)
  }, [paper, width, height, tone])
  return (
    <canvas
      ref={canvas}
      width={width * 2}
      height={height * 2}
      aria-hidden
      {...props}
    />
  )
}
