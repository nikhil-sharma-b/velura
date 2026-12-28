import { HardDrivesIcon } from "@phosphor-icons/react"

import { STORAGE_LIMIT_BYTES } from "@/convex/lib/storage"
import {
  storageLabel,
  storageLevel,
} from "@/features/library/lib/storage-label"
import { cn } from "@/lib/utils"

/** The bar, in pixels, and the least of it that shows as used. */
const TRACK = 120
const LEAST = 2

/**
 * How much of the account's room is used, at the bottom left of the library
 * (12a, 12m, 12n). A block where it will be until that is known (12g).
 */
export function StorageMeter({
  bytes,
  className,
}: {
  bytes: number | undefined
  className?: string
}) {
  const frame = cn("flex min-h-4 items-center", className)
  if (bytes === undefined)
    return (
      <div aria-hidden className={frame}>
        <span className="h-2 w-68 max-w-full rounded-full bg-hairline/50" />
      </div>
    )

  const level = storageLevel(bytes)
  const used = Math.min(
    TRACK,
    Math.max(LEAST, Math.round((bytes / STORAGE_LIMIT_BYTES) * TRACK))
  )
  return (
    <div
      data-slot="storage-meter"
      data-level={level}
      className={cn(
        frame,
        "text-meta leading-[15px] tabular-nums",
        level === "normal" ? "text-ink-2" : "text-vermilion-ink"
      )}
    >
      <HardDrivesIcon aria-hidden className="size-4 shrink-0" />
      <span
        aria-hidden
        className="ml-2 h-1 w-30 shrink-0 rounded-[2px] bg-hairline"
      >
        <span
          className={cn(
            "block h-full rounded-[2px]",
            level === "normal" && "bg-ink-2",
            level === "nearly-full" && "bg-vermilion",
            level === "full" && "bg-vermilion-ink"
          )}
          style={{ width: used }}
        />
      </span>
      <p className="ml-3">{storageLabel(bytes)}</p>
    </div>
  )
}
