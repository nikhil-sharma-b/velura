"use client"

import type { ComponentProps, ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { KeyHint, KeyHints } from "@/components/ui/kbd"
import { PickedFill } from "@/components/ui/picked-fill"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { IconButton } from "./icon-button"

/** Puts a control's tooltip 10 under the bar rather than 8 under itself. */
const TIP_OFFSET = 15

/**
 * The bar at the top of the painting for the tool in the hand: 636 wide
 * whatever it holds, so that no button moves as tools are tried. In a window
 * with less room than that it scrolls.
 */
export function StudioBar({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="toolbar"
      data-studio-bar
      className={cn(
        "pointer-events-auto isolate flex h-11.5 w-159 max-w-full items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-xl raised p-1 [scrollbar-width:none] *:shrink-0",
        className
      )}
      {...props}
    />
  )
}

/** One of its icons, on a chip that stays inked while what it does is on. */
export function BarButton({
  className,
  children,
  ...props
}: ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      side="bottom"
      sideOffset={TIP_OFFSET}
      size="icon-lg"
      {...props}
      className={cn(
        "aria-checked:bg-transparent! aria-pressed:bg-transparent! [&_svg:not([class*='size-'])]:size-5",
        className
      )}
    >
      <PickedFill className="-inset-px group-aria-checked/button:bg-ink/8 group-aria-pressed/button:bg-ink/8" />
      {children}
    </IconButton>
  )
}

/** What a setting is called and what it is at, on a chip that opens it. */
export function BarField({
  label,
  value,
  tip,
  className,
  disabled,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "value"> & {
  label: string
  value: ReactNode
  /** What the tooltip says, where the label and value leave any to say. */
  tip?: ReactNode
}) {
  const field = (
    <Button
      variant="ghost"
      {...props}
      aria-disabled={disabled}
      className={cn(
        "h-9 justify-start gap-2 rounded-md px-2.25 text-ink-2 not-aria-disabled:hover:text-ink-2 aria-expanded:text-ink-2 max-md:h-9",
        className
      )}
    >
      {label}
      <span
        className={cn("tabular-nums", !disabled && "text-ink")}
        data-slot="bar-value"
      >
        {value}
      </span>
      {children}
    </Button>
  )
  if (!tip) return field
  return (
    <Tooltip>
      <TooltipTrigger asChild>{field}</TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={TIP_OFFSET}>
        {tip}
      </TooltipContent>
    </Tooltip>
  )
}

export function BarDivider({ className }: { className?: string }) {
  return <div aria-hidden className={cn("h-5 w-px bg-hairline", className)} />
}

/**
 * The end of the bar, set off from the controls, where its tip goes: as far
 * right as there is, and a little closer to the line where that is tight.
 */
export function BarEnd({ children }: { children: ReactNode }) {
  return (
    <div className="ml-auto flex min-w-0 shrink! items-center *:shrink-0 max-[684px]:hidden">
      <BarDivider />
      <span className="w-2.5 min-w-1 shrink!" />
      {children}
    </div>
  )
}

/** Beside a control's name in its tooltip: how to reach it, or why not. */
export function TipHint({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 in-data-[slot=tooltip-content]:text-ink-3">
      {children}
    </span>
  )
}

/**
 * The quiet end of the bar: the keys that change what the tool does, each with
 * its action, or in words what ends the shape under way. It fills what the
 * controls leave, and goes where they leave nothing.
 */
export function BarTip({
  keys = [],
  children,
}: {
  keys?: readonly (readonly [key: string | undefined, action: string])[]
  children?: ReactNode
}) {
  if (children)
    return (
      <span
        data-testid="bar-tip"
        className="text-meta whitespace-nowrap text-ink-2 max-[684px]:hidden"
      >
        {children}
      </span>
    )
  const bound = keys.filter(([key]) => key)
  if (!bound.length) return null
  return (
    <KeyHints data-testid="bar-tip" className="max-[684px]:hidden">
      {bound.map(([key, action]) => (
        <KeyHint key={action} keys={key!}>
          {action}
        </KeyHint>
      ))}
    </KeyHints>
  )
}
