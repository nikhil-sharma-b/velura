"use client"

import { RadioGroup } from "radix-ui"
import { useId } from "react"

import { PAPERS, type Engine, type Paper } from "@/engine"
import { PAPER_LABELS, PaperSwatch } from "./paper-swatch"
import { cn } from "@/lib/utils"

/** A swatch in CSS pixels; it shows twice that in paper. */
const SWATCH = { width: 90, height: 48 }

function Swatch({ paper }: { paper: Paper }) {
  return (
    <span
      className={cn(
        "relative block h-12 rounded-lg after:absolute after:inset-0 after:rounded-lg after:border after:border-hairline after:transition-colors after:duration-tooltip",
        "group-hover/paper:after:border-ink-2 group-data-checked/paper:after:border-2 group-data-checked/paper:after:border-ink",
        // The ring goes round the paper, and not its name as well.
        "group-focus-visible/paper:outline-2 group-focus-visible/paper:outline-offset-2 group-focus-visible/paper:outline-focus-ring"
      )}
    >
      <PaperSwatch
        paper={paper}
        {...SWATCH}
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
