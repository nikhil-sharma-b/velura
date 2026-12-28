import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** What a section is about, under its title. */
export function SectionText({ children }: { children: ReactNode }) {
  return <p className="text-label leading-5 text-ink-2">{children}</p>
}

/** The name over a group of rows. */
export function GroupLabel({
  className,
  ...props
}: React.ComponentProps<"h3">) {
  return (
    <h3
      className={cn("pt-6 pb-1 text-label leading-4 font-medium", className)}
      {...props}
    />
  )
}

/**
 * One setting: its name and a hint on the left, its control on the right. It
 * applies at once. `line` rules it off from the next.
 */
export function SettingRow({
  label,
  hint,
  labelId,
  hintId,
  line = false,
  children,
}: {
  label: string
  hint: string
  /** For the control to be named and described by. */
  labelId: string
  hintId: string
  line?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 py-3 max-sm:flex-wrap",
        line && "border-b border-hairline"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 max-sm:min-w-40">
        <span id={labelId} className="text-label leading-4">
          {label}
        </span>
        <span id={hintId} className="text-meta text-ink-2">
          {hint}
        </span>
      </div>
      {children}
    </div>
  )
}
