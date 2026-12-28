import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * A number that follows what the hand is doing on the painting: how far a box
 * is turned, or where a guide is.
 */
export function CanvasPill({ className, ...props }: ComponentProps<"output">) {
  return (
    <output
      className={cn(
        "pointer-events-none absolute flex h-6 items-center rounded-full bg-ink/90 px-2.5 text-meta whitespace-nowrap text-paper tabular-nums",
        className
      )}
      {...props}
    />
  )
}
