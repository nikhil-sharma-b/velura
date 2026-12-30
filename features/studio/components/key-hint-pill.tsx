import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

/** A keycap on a pill of ink, which is drawn in the painting's paper. */
export const ON_INK_CAP =
  "border-[#5e5950] bg-paper/10 text-current in-data-[paper=dark]:border-[#a39c90]"

/** A key, or none for what the pointer alone does, and what it does. */
export type KeyHintPair = readonly [key: string | null, action: string]

/**
 * The keys that change what the pointer is on or what is being dragged, on a
 * pill under the tool's bar (7c, 7d, 8d, 40h, 40i). It takes no press, and is
 * there only while there is something to name.
 */
export function KeyHintPill({ hints }: { hints: readonly KeyHintPair[] }) {
  return (
    <div
      data-testid="key-hint-pill"
      className={cn(
        "pointer-events-none flex shrink-0 items-center gap-3 rounded-[14px] bg-ink/90 px-3 text-meta whitespace-nowrap text-ink-3",
        // As tall as what is in it: a keycap, or a line of words alone (8d).
        hints.some(([key]) => key) ? "h-7.5" : "h-6.75"
      )}
    >
      {hints.map(([key, action]) => (
        <span key={action} className="flex items-center gap-1.5">
          {key && (
            <Kbd className={cn("h-4.5 min-w-5.25", ON_INK_CAP)}>{key}</Kbd>
          )}
          {action}
        </span>
      ))}
    </div>
  )
}
