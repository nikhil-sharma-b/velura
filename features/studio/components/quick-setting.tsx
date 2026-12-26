"use client"

import type { ReactNode } from "react"

import { returnFocusForKeysOnly } from "@/lib/input-modality"

import { IconButton } from "./icon-button"
import { MenuNotch } from "./menu-notch"
import { Popover as PopoverPrimitive } from "./popover"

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
    <PopoverPrimitive.Root modal>
      <PopoverPrimitive.Trigger asChild>
        <IconButton
          label={`${label}: ${value}`}
          side="right"
          variant="ghost"
          className="relative h-auto w-8 flex-col gap-0.5 rounded-lg px-0 py-1"
        >
          {icon}
          <span className="text-[10px] leading-none font-medium text-foreground/75 tabular-nums">
            {readout}
          </span>
          <MenuNotch />
        </IconButton>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          onCloseAutoFocus={returnFocusForKeysOnly}
          side="right"
          align="start"
          sideOffset={10}
          collisionPadding={12}
          aria-label={`${label} adjustment`}
          className="z-50 w-56 rounded-xl border bg-background p-3 shadow-xl outline-none"
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
