import { cn } from "@/lib/utils"

/**
 * Holds the place of something still loading, at its final size, so nothing
 * moves when it comes. It keeps still: there is nothing to watch.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("rounded-sm bg-hairline", className)}
      {...props}
    />
  )
}

export { Skeleton }
