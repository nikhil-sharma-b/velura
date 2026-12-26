import { cn } from "@/lib/utils"

/**
 * The mark beside a setting that is no longer what was saved, or no longer the
 * default. The label beside it is 6px away.
 */
function ChangedDot({
  label = "Changed",
  className,
  ...props
}: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      data-slot="changed-dot"
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full bg-vermilion",
        className
      )}
      {...props}
    />
  )
}

export { ChangedDot }
