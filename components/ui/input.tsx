import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-sm border border-hairline bg-field px-2.5 text-label text-ink transition-colors duration-tooltip file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-label file:font-medium file:text-ink placeholder:text-ink-2 enabled:hover:border-ink-2 disabled:text-ink-3 disabled:placeholder:text-ink-3 aria-invalid:border-vermilion-ink enabled:hover:aria-invalid:border-vermilion-ink",
        className
      )}
      {...props}
    />
  )
}

export { Input }
