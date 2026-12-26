import { WarningIcon as Warning } from "@phosphor-icons/react/ssr"

import { cn } from "@/lib/utils"

/**
 * Phosphor's Light warning, thickened by a 0.45px stroke in its own colour: at
 * 16px the bare one is too thin to read as a warning. Beside a heading of
 * several lines it is centred on the first.
 */
function WarningIcon({
  className,
  ...props
}: React.ComponentProps<typeof Warning>) {
  return (
    <Warning
      aria-hidden
      weight="light"
      stroke="currentColor"
      // Of the icon's 256 units, 16 to a pixel.
      strokeWidth={0.45 * 16}
      className={cn("size-4 shrink-0 text-vermilion-ink", className)}
      {...props}
    />
  )
}

export { WarningIcon }
