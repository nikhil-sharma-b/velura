"use client"

import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { useEffect, useId, useRef, useState } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Kbd, KeyHint, KeyHints } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"

import { usePlatform } from "../hooks/use-keybinds"
import { chordFromEvent, formatChord } from "../lib/chord"
import { closesPalette, paletteEntries, rememberRecent } from "../lib/palette"
import type { Registry } from "../lib/registry"

const RECENT_KEY = "velura.recentCommands"

function readRecent(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
    return Array.isArray(stored)
      ? stored.filter((id) => typeof id === "string")
      : []
  } catch {
    return []
  }
}

function writeRecent(recent: readonly string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent))
  } catch {
    // A private window without storage forgets what ran; nothing else breaks.
  }
}

/**
 * Every command in a registry, searchable by name; before anything is typed,
 * the ones run last. A command that can't run stays listed with the reason and
 * is passed over by the arrows, the pointer and Enter alike. There is no
 * scrim, so the painting stays in view, and the sheet is held by its top, so
 * it grows downward only.
 *
 * The command that opens it is left out: running it from here would only close
 * what is already open. Its chord still closes the palette while the search
 * field has focus, since the window's keybinds leave keys typed into a field
 * alone. A chord the search needs for itself, such as a plain letter, is typed
 * instead (see `closesPalette`).
 */
export function CommandPalette<Context>({
  registry,
  context,
  open,
  onOpenChange,
  toggleId,
  whereItLives,
}: {
  registry: Registry<Context>
  context: Context
  open: boolean
  onOpenChange: (open: boolean) => void
  toggleId: string
  /** Where to look for what no command matches. */
  whereItLives: (query: string) => string
}) {
  const platform = usePlatform()
  const listId = useId()
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>([])
  // Each opening starts from an empty search, and rereads what ran recently
  // so a run in another tab is picked up too.
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery("")
      setActive(0)
      setRecent(readRecent())
    }
  }

  /**
   * The dialog stays mounted while it animates out, and the search field would
   * keep focus all that time: the window's keybinds leave a focused field's
   * keys alone, so the first keys after closing would go nowhere. Letting go
   * of focus as it closes hands them back to the canvas at once.
   */
  const setOpen = (next: boolean) => {
    if (!next) search.current?.blur()
    onOpenChange(next)
  }

  /**
   * Reopened before it has finished animating out, the dialog keeps the
   * content it already had and does not focus it again on mounting, so it
   * would sit open with every key going past it. Focusing on each opening
   * covers that as well as the ordinary case.
   */
  useEffect(() => {
    if (open) search.current?.focus()
  }, [open])

  const searching = !!query.trim()
  const entries = open
    ? paletteEntries(registry, context, query, recent, [toggleId])
    : []
  // Those that can run lead, so they are the rows to walk.
  const runnable = entries.filter((entry) => !entry.unavailable).length
  const unavailable = entries.length - runnable
  const highlighted = runnable ? Math.min(active, runnable - 1) : -1

  // The arrow keys can walk past the rows in view, and a new search starts from
  // its first; the row in hand is brought into view.
  useEffect(() => {
    if (!open) return
    document
      .getElementById(`${listId}-${highlighted}`)
      ?.scrollIntoView({ block: "nearest" })
  }, [open, listId, highlighted, query])

  const run = (index: number) => {
    const entry = entries[index]
    if (!entry || entry.unavailable) return
    const next = rememberRecent(recent, entry.command.id)
    setRecent(next)
    writeRecent(next)
    // Closed first, so a command that moves focus or opens a panel of its own
    // is not undone by the dialog handing focus back as it goes.
    setOpen(false)
    entry.command.run(context)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Mid-composition the keys are the input method's, not ours.
    if (event.nativeEvent.isComposing) return
    if (closesPalette(registry, chordFromEvent(event), toggleId)) {
      event.preventDefault()
      setOpen(false)
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      if (runnable) setActive((highlighted + step + runnable) % runnable)
    } else if (event.key === "Enter") {
      // Enter that confirms an IME composition is the input's, not a run.
      event.preventDefault()
      run(highlighted)
    }
  }

  const openKey = registry.keybinds(toggleId)[0]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-transparent"
        className="top-30 translate-y-0 grid-cols-1 gap-0 overflow-hidden p-0 sm:max-w-140"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search for a command and press Enter to run it.
        </DialogDescription>
        <div className="flex h-13 items-center gap-2.5 border-b border-hairline px-4">
          <MagnifyingGlassIcon
            aria-hidden
            weight="light"
            className="size-5 shrink-0 opacity-60"
          />
          <input
            ref={search}
            role="combobox"
            aria-label="Search commands"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={
              runnable ? `${listId}-${highlighted}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            placeholder="Search commands…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-ink-2"
          />
          <Kbd size="lg">Esc</Kbd>
        </div>
        <div className="p-1.5">
          <p
            role="status"
            className={cn(
              "text-ink-2",
              entries.length
                ? "px-2.5 pt-2 pb-1 text-meta"
                : "px-2.5 py-7 text-center leading-5 wrap-anywhere"
            )}
          >
            {entries.length ? (
              searching ? (
                <>
                  {entries.length}{" "}
                  {entries.length === 1 ? "command" : "commands"}
                  {unavailable > 0 &&
                    ` · ${unavailable} not available right now`}
                </>
              ) : (
                "Recent"
              )
            ) : searching ? (
              <>
                No commands match “{query.trim()}”.
                <br />
                {whereItLives(query)}
              </>
            ) : (
              <>
                Commands you run are listed here.
                <br />
                Type to find one by name.
              </>
            )}
          </p>
          <ul
            id={listId}
            role="listbox"
            aria-label="Commands"
            className="scroll-rounded max-h-[min(18rem,calc(100dvh-17.5rem))] overflow-y-auto [--scroll-inset:0px]"
          >
            {entries.map(
              ({ command, keybinds, unavailable: reason }, index) => (
                <li
                  key={command.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === highlighted}
                  aria-disabled={!!reason}
                  onPointerMove={reason ? undefined : () => setActive(index)}
                  onClick={() => run(index)}
                  className={cn(
                    "group/row flex h-9 cursor-default items-center gap-2 rounded-sm px-2.5 aria-disabled:text-ink-3",
                    index === highlighted && "bg-ink/6"
                  )}
                >
                  <span className="truncate">{command.label}</span>
                  <span className="min-w-0 flex-1 truncate text-meta text-ink-2 group-aria-disabled/row:text-ink-3">
                    {reason ?? command.category}
                  </span>
                  {keybinds[0] !== undefined && (
                    <Kbd
                      size="lg"
                      className="group-aria-disabled/row:bg-transparent group-aria-disabled/row:text-ink-3"
                    >
                      {formatChord(keybinds[0], platform)}
                    </Kbd>
                  )}
                </li>
              )
            )}
          </ul>
        </div>
        <div className="flex h-9 items-center justify-between border-t border-hairline px-4">
          <KeyHints size="lg">
            <KeyHint size="lg" keys="↑↓">
              Move
            </KeyHint>
            <KeyHint size="lg" keys="↵">
              Run
            </KeyHint>
            <KeyHint size="lg" keys="Esc">
              Close
            </KeyHint>
          </KeyHints>
          {openKey !== undefined && (
            <KeyHint
              size="lg"
              keys={formatChord(openKey, platform)}
              className="max-sm:hidden"
            >
              opens this anywhere
            </KeyHint>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
