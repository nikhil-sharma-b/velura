"use client"

import type { ComponentProps, ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/**
 * A button whose only content is an icon, and so whose only name is its
 * tooltip. One label serves both the pointer and the screen reader, because a
 * control the eye cannot read is a control that must say the same thing twice.
 *
 * An `aria-label` overrides the spoken name only, for a control whose context
 * the eye gets from where it sits — a card's "Share" — and the ear does not.
 * It should start with the label, so what is said matches what is shown.
 *
 * A `shortcut` goes beside the name. A `detail` adds a second, quieter line
 * under it, for what the button does that its icon cannot show; while the
 * button is disabled its `reason` takes that line. Disabled, the button still
 * takes focus and the pointer, so its name can be read.
 *
 * `hushed`, it has no tooltip: what it opened stands in that place. `tip` is
 * what else the tooltip is told, for one a frame places by itself. `stays`, a
 * press leaves the tooltip up.
 */
export function IconButton({
  label,
  side = "top",
  align,
  alignOffset,
  sideOffset,
  hushed = false,
  stays,
  tip,
  shortcut,
  detail,
  reason,
  disabled,
  children,
  ...props
}: ComponentProps<typeof Button> & {
  label: string
  side?: ComponentProps<typeof TooltipContent>["side"]
  align?: ComponentProps<typeof TooltipContent>["align"]
  alignOffset?: number
  sideOffset?: number
  hushed?: boolean
  stays?: boolean
  tip?: Omit<ComponentProps<typeof TooltipContent>, "children">
  shortcut?: ReactNode
  detail?: ReactNode
  children: ReactNode
}) {
  const more = (disabled && reason) || detail
  return (
    <Tooltip stays={stays}>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          {...props}
          aria-disabled={disabled || props["aria-disabled"]}
          aria-label={props["aria-label"] ?? label}
        >
          {children}
        </Button>
      </TooltipTrigger>
      {!hushed && (
        <TooltipContent
          side={side}
          align={align}
          alignOffset={alignOffset}
          sideOffset={sideOffset}
          {...tip}
        >
          {more ? (
            // The name keeps to one line with its shortcut at the far end, and
            // the rest sits under both, so neither breaks the other's line.
            <span className="flex flex-col gap-0.5 py-1">
              <span className="flex items-center justify-between gap-3 whitespace-nowrap">
                {label}
                {shortcut}
              </span>
              <span className="max-w-52 in-data-[slot=tooltip-content]:text-ink-3">
                {more}
              </span>
            </span>
          ) : (
            <>
              {label}
              {shortcut}
            </>
          )}
        </TooltipContent>
      )}
    </Tooltip>
  )
}
