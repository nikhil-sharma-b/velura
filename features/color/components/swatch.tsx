import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Eight to a row; the rest go to the next. */
export function SwatchRow({
  children,
  ...props
}: ComponentProps<"div"> & { children: ReactNode }) {
  return (
    <div {...props} className="flex flex-wrap gap-2">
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
      aria-label={label}
      title={hex}
      className={cn(
        // Pressed anywhere up to half way to the next one.
        "relative block size-6 rounded-full border border-[#1e1c19]/10 after:absolute after:-inset-[5px] after:rounded-full",
        className
      )}
      style={{ backgroundColor: hex }}
    />
  )
}
