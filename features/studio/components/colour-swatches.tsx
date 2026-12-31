"use client"

import type { Ref } from "react"

import type { Engine } from "@/engine"
import { lostOn } from "@/features/color/lib/contrast"
import type { PaletteStore } from "@/features/color/lib/palette-store"
import { cn } from "@/lib/utils"

import { IconButton } from "./icon-button"

/** The studio's own ink, vermilion, sage, stone and mist, for a new artist. */
const FIRST_COLOURS = ["#1e1c19", "#d9542b", "#9aa38e", "#b8ae9c", "#5e6b73"]
/** How many there are beside the current one. */
const OTHERS = 4
/** A colour gives as a whole, and takes the pen as far out as at rest. */
const GIVES = "gives [--give:0.88] active:after:size-12"

/**
 * The colour in the hand, which opens the colour picker, among the ones last
 * painted with. It keeps its place whatever is around it.
 */
export function ColourSwatches({
  engine,
  hex,
  store,
  open,
  onToggle,
  ref,
}: {
  engine: Pick<Engine, "dispatch">
  /** The colour in the hand. */
  hex: string
  store: PaletteStore
  /** Whether the colour picker is open. */
  open: boolean
  onToggle(): void
  /** The colour in the hand. */
  ref?: Ref<HTMLButtonElement>
}) {
  const { recent } = store.usePaletteState()
  const others = [...new Set([...recent, ...FIRST_COLOURS])]
    .filter((other) => other !== hex)
    .slice(0, OTHERS)
    .map((other) => (
      <IconButton
        key={other}
        label={`Paint with ${other}`}
        onClick={() => void engine.dispatch({ type: "setColor", hex: other })}
        data-lost={lostOn(other)}
        // The ring follows the theme, though what is under it does not (5a).
        className={cn(
          "size-5 rounded-full data-[lost=light]:border-ink/15 dark:data-[lost=dark]:border-[#ece6da]/24",
          GIVES
        )}
        style={{ backgroundColor: other }}
      >
        <span />
      </IconButton>
    ))
  return (
    <div
      role="group"
      aria-label="Colours"
      className="flex items-center gap-2.5"
    >
      {others[0]}
      <IconButton
        ref={ref}
        label="Colour"
        aria-pressed={open}
        aria-expanded={open}
        // As a popover's trigger is marked, so the edge stays while it is open.
        data-state={open ? "open" : "closed"}
        onClick={onToggle}
        className={cn(
          "size-7 rounded-full border-3 border-paper shadow-swatch",
          GIVES
        )}
        style={{ backgroundColor: hex }}
      >
        <span />
      </IconButton>
      {others.slice(1)}
    </div>
  )
}
