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
  children,
}: {
  label: string
  value: string
  readout: string
  icon: ReactNode
  children: ReactNode
}) {
  // The value sits under the icon rather than beside it, so the panel keeps
  // the tool bar's width: a readout is what tells a setting from a tool.
  return (
    <Popover.Root modal>
      <Popover.Trigger asChild>
        <IconButton
          label={`${label}: ${value}`}
          side="right"
          variant="ghost"
          size="icon"
          className="h-auto flex-col gap-0.5 py-1 [&_svg:not([class*='size-'])]:size-5"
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
          side="right"
          align="start"
          aria-label={`${label} adjustment`}
          className="w-56"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
