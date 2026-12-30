"use client"

import { DropIcon } from "@phosphor-icons/react"
import type { Ref } from "react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/**
 * That wet paint is not drying, which stays up with the top edge away (app
 * redesign 40). A press lets it dry again.
 */
export function DryingPausedPill({
  onResume,
  held,
  ref,
}: {
  onResume(): void
  /** Nothing may change the painting just now, with a version on the canvas. */
  held: boolean
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          variant="outline"
          size="sm"
          aria-disabled={held}
          onClick={onResume}
          // It takes the pointer with its edge away. The overlay is mixed into
          // its fill, so the painting never shows through.
          className="pointer-events-auto ml-3 gap-1.5 rounded-full bg-paper-raised pr-3 pl-2.5 text-meta not-aria-disabled:hover:bg-[color-mix(in_srgb,var(--ink)_6%,var(--paper-raised))] not-aria-disabled:active:bg-[color-mix(in_srgb,var(--ink)_10%,var(--paper-raised))]"
        >
          <DropIcon />
          Drying paused
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">Resume drying</TooltipContent>
    </Tooltip>
  )
}
