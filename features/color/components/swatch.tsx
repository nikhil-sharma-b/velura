"use client"

import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { lostOn } from "../lib/contrast"

/** Eight to a row; the rest go to the next. */
const PER_ROW = 8

/** How far along the colours each arrow goes. */
const STEPS: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -PER_ROW,
  ArrowDown: PER_ROW,
}

/**
 * Colours side by side, which Tab stops at once however many there are: the
 * arrows go from one to the next. `swatch` draws each, with the `tabIndex` it
 * is to have. What comes after them, as `children`, is a stop of its own.
 */
export function SwatchRow({
  colors,
  swatch,
  children,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  colors: readonly string[]
  swatch(hex: string, index: number, tabIndex: 0 | -1): ReactNode
  children?: ReactNode
}) {
  const row = useRef<HTMLDivElement>(null)
  const [reached, setReached] = useState(0)
  // It may have been the last of them, and gone since.
  const stop = Math.min(reached, colors.length - 1)

  const swatches = () => [
    ...row.current!.querySelectorAll<HTMLElement>("[data-swatch]"),
  ]
  const step = (event: KeyboardEvent) => {
    const by = STEPS[event.key]
    const all = swatches()
    const at = all.indexOf(event.target as HTMLElement)
    if (by === undefined || at < 0) return
    event.preventDefault()
    const last = all.length - 1
    // A shorter row below is gone into at its end.
    const isLastRow = Math.floor(at / PER_ROW) === Math.floor(last / PER_ROW)
    all[isLastRow ? at + by : Math.min(last, at + by)]?.focus()
  }

  return (
    <div
      role="group"
      {...props}
      ref={row}
      onFocus={(event) => {
        const at = swatches().indexOf(event.target)
        if (at >= 0) setReached(at)
      }}
      onKeyDown={step}
      className={cn("flex flex-wrap gap-2", props.className)}
    >
      {colors.map((hex, index) => swatch(hex, index, index === stop ? 0 : -1))}
      {children}
    </div>
  )
}

/** A colour kept to hand, which a press paints with. */
export function Swatch({
  hex,
  label,
  className,
  ...props
}: Omit<ComponentProps<"button">, "children"> & {
  hex: string
  label: string
}) {
  return (
    <button
      {...props}
      type="button"
      data-swatch
      data-lost={lostOn(hex)}
      aria-label={label}
      title={hex}
      className={cn(
        // Pressed anywhere up to half way to the next one.
        "relative block size-6 gives rounded-full border border-transparent [--give:0.88] after:absolute after:-inset-[5px] after:rounded-full active:after:-inset-2 data-[lost=light]:border-ink/10 dark:data-[lost=dark]:border-picker-keyline",
        className
      )}
      style={{ backgroundColor: hex }}
    />
  )
}

/** As many places held for colours still being read, under the same rows. */
export function SwatchPlaces({
  count,
  children,
}: {
  count: number
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="size-6 rounded-full" />
      ))}
      {children}
    </div>
  )
}
