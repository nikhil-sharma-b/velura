"use client"

import { RadioGroup } from "radix-ui"
import { useEffect, useId, useRef } from "react"

import { PAPERS, paperSwatch, type Engine, type Paper } from "@/engine"
import { cn } from "@/lib/utils"

const PAPER_LABELS: Record<Paper, string> = {
  "hot-press": "Hot press",
  "cold-press": "Cold press",
  rough: "Rough",
}

/** A swatch in CSS pixels; it shows twice that in paper. */
const SWATCH = { width: 90, height: 48 }
/** The paper in shade at the foot of a valley, and lit at the top of a peak. */
const VALLEY = [162, 154, 145]
const PEAK = [213, 205, 196]

/** The paper's own grain, a document pixel a texel. */
function swatchOf(paper: Paper): ImageData {
  const width = SWATCH.width * 2
  const height = SWATCH.height * 2
  const heights = paperSwatch(paper, width)
  const image = new ImageData(width, height)
  for (let i = 0; i < width * height; i++) {
    const lit = heights[i] / 255
    for (let channel = 0; channel < 3; channel++)
      image.data[i * 4 + channel] =
        VALLEY[channel] + (PEAK[channel] - VALLEY[channel]) * lit
    image.data[i * 4 + 3] = 255
  }
  return image
}

function Swatch({ paper }: { paper: Paper }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    canvas.current?.getContext("2d")?.putImageData(swatchOf(paper), 0, 0)
  }, [paper])
  return (
    <span
      className={cn(
        "relative block h-12 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border after:border-hairline after:transition-colors after:duration-tooltip",
        "group-hover/paper:after:border-ink-2 group-data-checked/paper:after:border-2 group-data-checked/paper:after:border-ink",
        // The ring goes round the paper, and not its name as well.
        "group-focus-visible/paper:outline-2 group-focus-visible/paper:outline-offset-2 group-focus-visible/paper:outline-focus-ring"
      )}
    >
      <canvas
        ref={canvas}
        width={SWATCH.width * 2}
        height={SWATCH.height * 2}
        aria-hidden
        className="block size-full rounded-lg"
      />
    </span>
  )
}

/**
 * The paper the document's fluid brushes paint on (fluid brushes 15). It is
 * the document's, not the brush's, so it is on the document's card; choosing
 * one is a step that undoes, and dries wet paint first.
 */
export function PaperPicker({
  engine,
  paper,
}: {
  engine: Pick<Engine, "dispatch">
  paper: Paper
}) {
  const id = useId()
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-label leading-4">
        <span id={id} className="text-ink-2">
          Paper
        </span>
        <span>{PAPER_LABELS[paper]}</span>
      </div>
      <RadioGroup.Root
        aria-labelledby={id}
        orientation="horizontal"
        value={paper}
        onValueChange={(choice) =>
          void engine.dispatch({ type: "setPaper", paper: choice as Paper })
        }
        className="grid grid-cols-3 gap-2"
      >
        {PAPERS.map((choice) => (
          <RadioGroup.Item
            key={choice}
            value={choice}
            className="group/paper space-y-1.5 text-left text-meta text-ink-2 focus-visible:outline-none data-checked:text-ink"
          >
            <Swatch paper={choice} />
            <span className="block">{PAPER_LABELS[choice]}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  )
}
