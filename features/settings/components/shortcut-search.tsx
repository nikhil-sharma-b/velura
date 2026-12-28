"use client"

import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import type { KeyboardEvent, RefObject } from "react"

import { Input } from "@/components/ui/input"
import { Kbd, KeyHint } from "@/components/ui/kbd"
import { usePlatform } from "@/features/commands/hooks/use-keybinds"
import {
  formatChord,
  MODIFIERS,
  normaliseKey,
  type Chord,
} from "@/features/commands/lib/chord"

/** What the list of shortcuts is searched for: a command's name, or its keys. */
export type ShortcutSearch = { name: string } | { keys: Chord }

/**
 * Finds a command by its name or by pressing its keys. A chord with ⌘, ⌃ or ⌥
 * is taken as the keys to look for; any other key types a name, so B or ⇧M is
 * found by what its command is called.
 */
export function ShortcutSearchField({
  field,
  search,
  chordOf,
  onSearch,
}: {
  field: RefObject<HTMLInputElement | null>
  search: ShortcutSearch
  /** The chord a key press stands for. */
  chordOf(event: KeyboardEvent): Chord
  onSearch(search: ShortcutSearch): void
}) {
  const platform = usePlatform()
  const keys = "keys" in search ? search.keys : undefined
  const clear = () => onSearch({ name: "" })

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Mid-composition the keys are the input method's, not ours.
    if (event.nativeEvent.isComposing) return
    const { key } = event
    if (event.metaKey || event.ctrlKey || event.altKey) {
      // AltGr is how some keyboards type @, and arrives as Ctrl and Alt.
      if (event.getModifierState("AltGraph")) return
      // One held alone is on its way to a chord.
      if ((MODIFIERS as readonly string[]).includes(normaliseKey(key))) return
      // Escape closes the dialog and Tab leaves the field, whatever is held.
      if (key === "Escape" || key === "Tab") return
      event.preventDefault()
      onSearch({ keys: chordOf(event) })
    } else if (keys && (key === "Backspace" || key === "Delete")) {
      event.preventDefault()
      clear()
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <MagnifyingGlassIcon
        aria-hidden
        className="pointer-events-none absolute top-2 left-[11px] size-4 text-ink opacity-60"
      />
      <Input
        ref={field}
        type="search"
        value={"name" in search ? search.name : ""}
        onChange={(event) => onSearch({ name: event.target.value })}
        onKeyDown={onKeyDown}
        placeholder={keys ? undefined : "Search shortcuts or press keys"}
        aria-label="Search shortcuts"
        className={
          keys
            ? "bg-paper-raised caret-transparent"
            : "bg-paper-raised pl-[34px]"
        }
      />
      <div
        role="status"
        className="pointer-events-none absolute inset-y-0 right-[11px] left-[35px] flex items-center justify-between gap-2 text-meta whitespace-nowrap text-ink-2"
      >
        {keys && (
          <>
            <Kbd
              size="lg"
              className="h-5.5 border-ink-3 bg-ink/10 px-[7px] font-medium text-ink"
            >
              {formatChord(keys, platform)}
            </Kbd>
            <span className="flex items-center gap-2">
              <span className="max-sm:hidden">Keys pressed</span>
              <button
                type="button"
                // The keyboard has the key, in the field itself.
                tabIndex={-1}
                onClick={() => {
                  clear()
                  field.current?.focus()
                }}
                className="pointer-events-auto flex transition-colors duration-tooltip hover:text-ink"
              >
                <KeyHint keys="⌫" className="text-inherit">
                  Clear
                </KeyHint>
              </button>
            </span>
          </>
        )}
      </div>
    </div>
  )
}
