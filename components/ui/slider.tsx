"use client"

import { Slider as SliderPrimitive } from "radix-ui"
import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The knob's centre runs from one end of the rail to the other, so the knob
 * itself never hangs over what is beside the slider.
 *
 * `mixed` is for several selected things that differ: a plain rail with no knob
 * to see until the hand or a key sets them all, the keys from `value`.
 */
function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  step = 1,
  ticks = false,
  mixed = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-valuetext": ariaValueText,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  ticks?: boolean
  mixed?: boolean
}) {
  const _values = React.useMemo(() => {
    const values = Array.isArray(value)
      ? value
      : Array.isArray(defaultValue)
        ? defaultValue
        : [min, max]
    // Off the steps, so that setting even the value one of them has is a
    // change.
    return mixed ? values.map((one) => one - step / 2) : values
  }, [mixed, value, defaultValue, min, max, step])

  const tickPositions = React.useMemo(() => {
    if (!ticks || step <= 0 || max <= min) return []
    return Array.from(
      { length: Math.floor((max - min) / step) + 1 },
      (_, index) => ((index * step) / (max - min)) * 100
    )
  }, [ticks, min, max, step])

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      data-mixed={mixed || undefined}
      defaultValue={defaultValue}
      value={mixed ? _values : value}
      min={min}
      max={max}
      step={step}
      className={cn(
        "group/slider relative flex w-full touch-none items-center select-none data-horizontal:h-5 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-5 data-vertical:flex-col",
        className
      )}
      {...props}
    >
      {/* Under the rail, which they stand a pixel out of either way. */}
      {tickPositions.map((position) => (
        <span
          key={position}
          data-slot="slider-tick"
          className={cn(
            "pointer-events-none absolute rounded-[1px] bg-hairline",
            props.orientation === "vertical"
              ? "h-0.5 w-1 translate-y-1/2"
              : "h-1 w-0.5 -translate-x-1/2"
          )}
          style={
            props.orientation === "vertical"
              ? { bottom: alongRail(position) }
              : { left: alongRail(position) }
          }
        />
      ))}
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative grow rounded-full bg-hairline group-data-[mixed]/slider:bg-ink group-data-[mixed]/slider:data-disabled:bg-ink-3 data-horizontal:mx-[7px] data-horizontal:h-0.5 data-vertical:my-[7px] data-vertical:w-0.5"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute rounded-full bg-ink select-none group-data-[mixed]/slider:hidden data-disabled:bg-ink-3 data-horizontal:h-full data-vertical:w-full"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          // The thumb carries role="slider", so the accessible name belongs
          // here rather than on the wrapper Radix puts the props on.
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-valuetext={ariaValueText}
          {...(mixed && {
            "aria-valuenow": undefined,
            "aria-valuetext": "Mixed",
          })}
          className={cn(
            "relative block size-3.5 shrink-0 rounded-full transition-shadow duration-tooltip select-none after:absolute after:-inset-2",
            !mixed &&
              "border-[1.5px] border-ink bg-paper-raised not-data-[disabled]:hover:shadow-[0_0_0_7px_color-mix(in_srgb,var(--ink)_8%,transparent)] not-data-[disabled]:active:shadow-[0_0_0_7px_color-mix(in_srgb,var(--ink)_8%,transparent)] data-disabled:border-ink-3"
          )}
        />
      ))}
    </SliderPrimitive.Root>
  )
}

/** Where a share of the range falls: the rail stops 7px short of each end. */
const alongRail = (percent: number) =>
  `calc(7px + (100% - 14px) * ${percent / 100})`

export { Slider }
