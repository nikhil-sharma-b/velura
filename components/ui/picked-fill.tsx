import { cn } from "@/lib/utils"

/**
 * What lies behind the one picked in a group whose ref is `glides`, which
 * moves it from one to the next. Each has one, and gives it its colour while it
 * is picked. The group is `isolate`, for this to lie under every label in it.
 */
export function PickedFill({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-fill
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 rounded-[inherit] transition-none duration-glide ease-appear",
        className
      )}
    />
  )
}
