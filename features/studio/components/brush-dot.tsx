"use client"

import { type PointerEvent, type Ref, useRef } from "react"

import { Popover } from "@/components/ui/popover"

import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import {
  draggedSize,
  LARGEST_TIP,
  type ToolNumber,
  toolOpacity,
  toolSize,
} from "../lib/tool-settings"
import { BrushCard, type BrushCardProps } from "./brush-card"
import { IconButton } from "./icon-button"

/** How wide the disc in the dot is drawn, in CSS px, at the ends of its range. */
const DISC = { least: 3, most: 20 }
/** How far a press has to move, in CSS px, to be a drag rather than a click. */
const DRAG_STARTS = 3

export type BrushDotProps = BrushCardProps & {
  open: Pick<OpenPanels, "brushCard">
  setOpen: SetPanelOpen<"brushCard">
  /** The dot is being dragged, or was let go of: the canvas shows the size. */
  onSizing(sizing: boolean): void
  ref?: Ref<HTMLButtonElement>
}

/**
 * The tool in the hand as a dot: its disc grows with the size and fades with
 * the opacity. Dragged sideways it sets the size; pressed, it opens the card
 * with the rest.
 */
export function BrushDot({
  open,
  setOpen,
  onSizing,
  ref,
  ...card
}: BrushDotProps) {
  const { engine, snapshot } = card
  const size = toolSize(snapshot)
  const opacity = toolOpacity(snapshot)
  /** Where the press on the dot began, and the size it began from. */
  const press = useRef<{ x: number; from: ToolNumber } | null>(null)
  /** That press has moved, so the click it ends in is not one. */
  const dragged = useRef(false)

  function drag(event: PointerEvent) {
    if (!press.current) return
    const dx = event.clientX - press.current.x
    if (!dragged.current) {
      if (Math.abs(dx) < DRAG_STARTS) return
      dragged.current = true
      onSizing(true)
    }
    const { from } = press.current
    void engine.dispatch(from.set(draggedSize(from, dx))).catch(() => {})
  }

  // In equal steps for equal ratios, as the size is dragged and stepped, so
  // the small sizes a hand uses most are told apart.
  const share = Math.max(0, Math.log(size.value) / Math.log(LARGEST_TIP))
  const px = size.mixed ? "mixed" : `${Number(size.value.toFixed(1))} px`
  const percent = opacity.mixed
    ? "mixed"
    : `${Math.round(opacity.value * 100)}%`

  return (
    <Popover.Root
      open={open.brushCard}
      onOpenChange={(next) => setOpen("brushCard", next)}
    >
      <Popover.Trigger asChild>
        <IconButton
          ref={ref}
          label="Brush settings"
          aria-label={`Brush settings: ${size.label.toLowerCase()} ${px}, ${opacity.label.toLowerCase()} ${percent}`}
          command={["brush.sizeDown", "brush.sizeUp"]}
          onPointerDown={(event) => {
            dragged.current = false
            if (event.button !== 0 || size.disabled) return
            press.current = { x: event.clientX, from: size }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={drag}
          onPointerCancel={() => {
            // No click follows this one.
            dragged.current = false
          }}
          onLostPointerCapture={() => {
            press.current = null
            onSizing(false)
          }}
          onClick={(event) => {
            // The click a drag ends in, where it ends in one: a finger's does
            // not, and the next may be a key's, which counts no presses.
            if (dragged.current && event.detail > 0) event.preventDefault()
            dragged.current = false
          }}
          className="size-7 touch-none rounded-full border-ink/30 aria-expanded:border-ink aria-expanded:bg-transparent"
        >
          <span
            aria-hidden
            className="rounded-full bg-ink"
            style={{
              width: DISC.least + (DISC.most - DISC.least) * share,
              aspectRatio: 1,
              // Never quite clear, or there would be no dot to read it by.
              opacity: Math.max(0.15, opacity.value),
            }}
          />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          sideOffset={12}
          aria-label="Brush settings"
          // The card itself, not its first field, which would keep the size
          // keys and every other to itself.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            ;(event.currentTarget as HTMLElement).focus()
          }}
          className="scroll-rounded flex max-h-[var(--radix-popover-content-available-height)] w-60 flex-col gap-3 overflow-y-auto px-4 pt-3.25 pb-2"
        >
          <BrushCard {...card} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
