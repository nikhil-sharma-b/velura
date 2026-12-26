"use client"

import type { ReactNode } from "react"

import { TooltipProvider } from "@/components/ui/tooltip"

import { IconButton } from "./icon-button"
import { RULER_SIZE } from "./rulers-and-guides"

/**
 * The controls' layout over the canvas, one slot to an edge or a card.
 *
 * They float in a box that steps in past the rulers while they show, so
 * nothing sits under them; only the controls move, never the canvas. The box
 * itself lets the pointer through to the canvas.
 */
export function StudioChrome({
  hidden,
  rulersVisible,
  topBar,
  quickSettings,
  toolRail,
  toolOptions,
  panels,
  children,
}: {
  /** Out of sight but still mounted, so what was open is open on return. */
  hidden: boolean
  rulersVisible: boolean
  topBar: ReactNode
  quickSettings: ReactNode
  toolRail: ReactNode
  toolOptions: ReactNode
  panels: ReactNode
  /** Whatever else is said over the canvas, above the controls. */
  children?: ReactNode
}) {
  return (
    <div
      className="pointer-events-none absolute right-0 bottom-0 motion-safe:transition-[top,left] motion-safe:duration-150 motion-safe:ease-out [&>*:not(.pointer-events-none)]:pointer-events-auto"
      style={{
        top: rulersVisible ? RULER_SIZE : 0,
        left: rulersVisible ? RULER_SIZE : 0,
      }}
      hidden={hidden}
      data-testid="studio-chrome"
    >
      {topBar}
      <TooltipProvider delayDuration={350}>
        {/* The rails and, beside them, what only the tool in the hand offers:
            those come and go with the tool, so they sit in a card of their own
            rather than stretching the rails, which keep one height whichever
            tool is held. */}
        <div className="pointer-events-none absolute top-[4.375rem] bottom-0 left-0 flex items-start">
          {/* One column holds both rails, so the gap between them stays the
              same however tall the adjustments grow. On a window too short for
              both (05) the column scrolls, never the studio under it, and ends
              12px short of the bottom edge. Its side and bottom padding is the
              margin the rails had, so their shadows are not cut off; it starts
              where the rails do, so the canvas above them still takes strokes.
              It takes the pointer, padding and all, so its scrollbar can be
              dragged. Its top and its height share one offset. */}
          <div
            data-testid="tool-rails"
            className="pointer-events-auto flex max-h-full flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-3 [scrollbar-width:thin] *:shrink-0"
          >
            {quickSettings}
            {toolRail}
          </div>
          {toolOptions}
        </div>
      </TooltipProvider>
      {panels}
      {children}
    </div>
  )
}

/**
 * Zen's one mark: says the controls are put away, not broken, and brings them
 * back.
 */
export function ZenMark({ onLeave }: { onLeave(): void }) {
  return (
    <IconButton
      label="Leave zen mode"
      command="view.zen"
      side="right"
      variant="ghost"
      // A white dot that subtracts itself from whatever is beneath: dark on
      // light paint, light on dark. The blend sits on the button, not the dot,
      // as opacity on the button would blend the dot only with the button.
      className="group absolute top-2 left-2 size-6 rounded-full p-0 mix-blend-difference hover:bg-transparent dark:hover:bg-transparent"
      onClick={onLeave}
    >
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full bg-white transition-transform group-hover:scale-150 motion-reduce:transition-none"
      />
    </IconButton>
  )
}
