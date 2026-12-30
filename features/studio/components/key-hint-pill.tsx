import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

/** A keycap on a pill of ink, which is drawn in the painting's paper. */
export const ON_INK_CAP =
  "border-[#5e5950] bg-paper/10 text-current in-data-[paper=dark]:border-[#a39c90]"

/**
 * The keys that change what the pointer is on or what is being dragged, on a
 * pill under the tool's bar (7c, 7d, 40h). It takes no press, and is there only
 * while there is something to name.
 */
export function KeyHintPill({
  hints,
}: {
  hints: readonly (readonly [key: string, action: string])[]
}) {
  return (
    <div
      data-testid="key-hint-pill"
      className="pointer-events-none flex h-7.5 shrink-0 items-center gap-3 rounded-[14px] bg-ink/90 px-3 text-meta whitespace-nowrap text-ink-3"
    >
      {hints.map(([key, action]) => (
        <span key={action} className="flex items-center gap-1.5">
          <Kbd className={cn("h-4.5 min-w-5.25", ON_INK_CAP)}>{key}</Kbd>
          {action}
        </span>
      ))}
    </div>
  )
}
