import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-sm border border-hairline bg-field px-2.5 py-2 text-label leading-normal text-ink transition-colors duration-tooltip placeholder:text-ink-2 enabled:hover:border-ink-2 disabled:text-ink-3 disabled:placeholder:text-ink-3 aria-invalid:border-vermilion-ink enabled:hover:aria-invalid:border-vermilion-ink",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
