"use client"

import { RadioGroup } from "radix-ui"
import * as React from "react"

import { CHOICE, CHOICE_TRACK } from "@/components/ui/styles"
import { cn } from "@/lib/utils"

/**
 * One of two or three choices, all in sight: a radio group, so the arrow keys
 * go from one to the next. A `value` of null is a mixed one, with nothing
 * picked. Needs an `aria-label` or `aria-labelledby`.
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
  options: readonly (readonly [value: T, label: React.ReactNode])[]
  onChange: (value: T) => void
}) {
  return (
    <RadioGroup.Root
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
      {options.map(([option, label]) => (
        <RadioGroup.Item key={option} value={option} className={CHOICE}>
          {label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}

export { Segmented }
