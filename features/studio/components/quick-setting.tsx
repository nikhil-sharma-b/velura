"use client"

import type { ReactNode } from "react"

import { Popover } from "@/components/ui/popover"

import { IconButton } from "./icon-button"
import { MenuNotch } from "./menu-notch"

/** Compact triggers keep adjustments close without covering the artwork. */
export function QuickSetting({
  label,
  value,
  readout,
  icon,
  side = "top",
  children,
}: {
  label: string
  value: string
  readout: string
  icon: ReactNode
  /** Which side its tooltip and its card open on: in from where it sits. */
  side?: "top" | "bottom"
  children: ReactNode
}) {
  // The value sits under the icon rather than beside it: a readout is what
  // tells a setting from a tool.
  return (
    <Popover.Root modal>
      <Popover.Trigger asChild>
        <IconButton
          label={`${label}: ${value}`}
          side={side}
          className="h-auto flex-col gap-0.5 py-1"
        >
          {icon}
          <span className="text-[10px] leading-none font-medium text-foreground/75 tabular-nums">
            {readout}
          </span>
          <MenuNotch />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={side}
          align="center"
          aria-label={`${label} adjustment`}
          className="w-56"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
