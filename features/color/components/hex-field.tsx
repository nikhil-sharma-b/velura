"use client"

import { useId, useState } from "react"

import { Input } from "@/components/ui/input"
import { canonicalHex } from "@/engine/color/hex"

/**
 * The colour as hex. What is typed applies as soon as it is a colour; until
 * then the field says that it is not one inside itself, so nothing around it
 * moves, and left like that it goes back to the last good colour.
 */
export function HexField({
  hex,
  onChange,
}: {
  hex: string
  onChange(hex: string): void
}) {
  // What is being typed, kept as typed so that a half-written value is not
  // rewritten underneath. Null while the field shows the colour in the hand.
  const [draft, setDraft] = useState<string | null>(null)
  const wrong = draft !== null && canonicalHex(draft) === null
  const problem = useId()

  return (
    // A label, so that a press on the # is one on the field.
    <label className="flex h-9 min-w-0 flex-1 cursor-text items-center gap-0.5 rounded-md border border-hairline px-2.5 text-label focus-ring-within transition-colors duration-tooltip hover:border-ink-2 has-aria-invalid:border-vermilion-ink has-aria-invalid:inset-ring-[0.5px] has-aria-invalid:inset-ring-vermilion-ink has-aria-invalid:outline-none">
      <span aria-hidden className="text-ink-2">
        #
      </span>
      <Input
        aria-label="Hex colour"
        aria-invalid={wrong || undefined}
        aria-describedby={problem}
        value={draft ?? hex.slice(1).toUpperCase()}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => {
          // Pasted with its #, it is the same colour.
          const typed = event.target.value.trim().replace(/^#/, "")
          setDraft(typed)
          const colour = canonicalHex(typed)
          if (colour) onChange(colour)
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
          // What is half typed is dropped first; the next one closes the picker.
          if (event.key === "Escape" && wrong) {
            event.preventDefault()
            setDraft(null)
          }
        }}
        className="h-full flex-1 rounded-none border-0 bg-transparent p-0 tracking-[0.04em] tabular-nums outline-none"
      />
      <span
        id={problem}
        role="status"
        className="shrink-0 text-meta text-vermilion-ink"
      >
        {wrong && "Not a colour"}
      </span>
    </label>
  )
}
