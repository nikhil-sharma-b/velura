"use client"

import { RadioGroup } from "radix-ui"
import * as React from "react"

import { PickedFill } from "@/components/ui/picked-fill"
import { CHOICE, CHOICE_TRACK } from "@/components/ui/styles"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { glides } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * One of two or three choices, all in sight: a radio group, so the arrow keys
 * go from one to the next. A `value` of null is a mixed one, with nothing
 * picked. Needs an `aria-label` or `aria-labelledby`.
 *
 * An option with a `reason` can't be had for now: it can be found but not
 * picked, and its tooltip says why.
 */
function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof RadioGroup.Root>,
  "value" | "defaultValue" | "onValueChange" | "onChange"
> & {
  value: T | null
  options: readonly (readonly [
    value: T,
    label: React.ReactNode,
    reason?: React.ReactNode,
  ])[]
  onChange: (value: T) => void
}) {
  return (
    <RadioGroup.Root
      ref={glides}
      data-slot="segmented"
      orientation="horizontal"
      className={cn(
        CHOICE_TRACK,
        "grid auto-cols-fr grid-flow-col gap-0.5",
        className
      )}
      value={value}
      onValueChange={(next) => onChange(next as T)}
      {...props}
    >
      {options.map(([option, label, reason]) =>
        reason ? (
          <Tooltip key={option}>
            <TooltipTrigger asChild>
              <RadioGroup.Item
                value={option}
                aria-disabled
                // Radix picks on a click, and the arrow keys make one.
                onClick={(event) => event.preventDefault()}
                className={CHOICE}
              >
                <PickedFill />
                {label}
              </RadioGroup.Item>
            </TooltipTrigger>
            <TooltipContent>{reason}</TooltipContent>
          </Tooltip>
        ) : (
          <RadioGroup.Item key={option} value={option} className={CHOICE}>
            <PickedFill />
            {label}
          </RadioGroup.Item>
        )
      )}
    </RadioGroup.Root>
  )
}

export { Segmented }
