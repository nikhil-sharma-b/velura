"use client"

import { Switch as SwitchPrimitive } from "radix-ui"
import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Applies the moment it is flipped. While its value is still `loading` it is
 * an empty pill of the same size: a knob would be a guess.
 */
function Switch({
  className,
  loading = false,
  disabled,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & { loading?: boolean }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        "inline-flex h-4.5 w-7.5 shrink-0 items-center rounded-full p-0.5 transition-colors duration-tooltip",
        loading
          ? "bg-ink/6"
          : "bg-hairline disabled:opacity-60 data-checked:bg-ink",
        className
      )}
      {...props}
    >
      {!loading && (
        <SwitchPrimitive.Thumb
          data-slot="switch-thumb"
          className="block size-3.5 rounded-full bg-paper-raised motion-safe:transition-transform motion-safe:duration-tooltip data-checked:translate-x-3"
        />
      )}
    </SwitchPrimitive.Root>
  )
}

export { Switch }
