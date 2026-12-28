"use client"

import {
  ArrowCounterClockwiseIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react"
import {
  type KeyboardEvent,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react"

import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ChangedDot } from "@/components/ui/changed-dot"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd, KeyHint } from "@/components/ui/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { WarningIcon } from "@/components/ui/warning-icon"
import {
  useBoundRegistry,
  useKeybindOverrides,
  writeKeybindOverrides,
} from "@/features/commands/hooks/use-keybind-overrides"
import { usePlatform } from "@/features/commands/hooks/use-keybinds"
import {
  chordFromEvent,
  formatChord,
  MODIFIERS,
  normaliseKey,
  type Chord,
} from "@/features/commands/lib/chord"
import {
  conflictFor,
  rebind,
  type RebindMode,
  resetCommand,
  unbind,
} from "@/features/commands/lib/overrides"
import { fuzzyScore } from "@/features/commands/lib/palette"
import type { Registry } from "@/features/commands/lib/registry"
import { cn } from "@/lib/utils"

/** The key being chosen for a command: another, or one in place of `replace`. */
interface Slot {
  id: string
  replace?: Chord
}

/** A key another command already has, waiting on a choice. */
interface Conflict extends Slot {
  chord: Chord
  /** What the other command is called. */
  owner: string
}

/** A key as the list draws it. */
const KEY = "h-5.5 px-[7px] transition-colors duration-tooltip"
/** While it is being chosen: 1.5px of vermilion round it in a hairline's place. */
const CHOOSING =
  "h-5.5 rounded-[4px] border-[1.5px] border-vermilion bg-paper-raised text-ink outline-none!"

/** In a button that says what it does to a tool, "tool" goes without saying. */
const short = (label: string) => label.replace(/ tool$/, "")

/** Finds the control for a key, or for adding one, to give it the focus. */
const slotName = (id: string, chord?: Chord) => `${id} ${chord ?? ""}`

/**
 * Every command's keys, by category. Clicking one waits for the key to have in
 * its place, + for another beside it, and ⌫ takes off the one in focus. Only
 * what differs from the defaults is stored.
 */
export function ShortcutsSection<Context>({
  defaults,
}: {
  defaults: Registry<Context>
}) {
  const platform = usePlatform()
  const overrides = useKeybindOverrides()
  const registry = useBoundRegistry(defaults)
  const [choosing, setChoosing] = useState<Slot>()
  const [conflict, setConflict] = useState<Conflict>()
  const [query, setQuery] = useState("")
  const removesId = useId()
  const list = useRef<HTMLDivElement>(null)
  /** Where the focus goes once a choice is over and what held it is gone. */
  const focusNext = useRef<string>(undefined)

  useEffect(() => {
    if (choosing || conflict || focusNext.current === undefined) return
    const [id] = focusNext.current.split(" ")
    const find = (slot: string) =>
      list.current?.querySelector<HTMLElement>(
        `[data-slot-name="${CSS.escape(slot)}"]`
      )
    ;(find(focusNext.current) ?? find(slotName(id)))?.focus()
    focusNext.current = undefined
  })

  const format = (chord: Chord) => formatChord(chord, platform)
  const keysOf = (chords: readonly Chord[]) =>
    chords.length > 0 ? chords.map(format).join(", ") : "no shortcut"

  /** Ends a choice, and goes back to the key it was about. */
  const finish = (slot: Slot, chord = slot.replace) => {
    focusNext.current = slotName(slot.id, chord)
    setChoosing(undefined)
    setConflict(undefined)
  }
  const begin = (slot: Slot) => {
    setConflict(undefined)
    setChoosing(slot)
  }
  const commit = (slot: Slot, chord: Chord, mode?: RebindMode) => {
    writeKeybindOverrides(
      rebind(defaults, overrides, slot.id, chord, {
        replace: slot.replace,
        mode,
      })
    )
    finish(slot, chord)
  }
  const chosen = (chord: Chord) => {
    if (!choosing || !chord) return
    const owner = conflictFor(registry, choosing.id, chord)
    if (owner) {
      setChoosing(undefined)
      setConflict({ ...choosing, chord, owner: owner.label })
    } else commit(choosing, chord)
  }
  const remove = (id: string, chord: Chord) => {
    const chords = registry.keybinds(id)
    const at = chords.indexOf(chord)
    focusNext.current = slotName(id, chords[at + 1] ?? chords[at - 1])
    writeKeybindOverrides(unbind(defaults, overrides, id, chord))
  }

  // Escape ends a choice before it would close the dialog, which hears of keys
  // at the document: the window does sooner.
  const slotAtHand = choosing ?? conflict
  const cancel = useEffectEvent(() => slotAtHand && finish(slotAtHand))
  const atHand = slotAtHand !== undefined
  useEffect(() => {
    if (!atHand) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [atHand])

  // The commands whose name the query abbreviates, in the registry's order;
  // categories left with none are dropped.
  const commands = registry
    .list()
    .filter((command) => fuzzyScore(query, command.label) !== undefined)
  const categories = registry
    .categories()
    .filter((category) => commands.some((c) => c.category === category))
  const isAt = (slot: Slot | undefined, id: string, replace?: Chord) =>
    slot?.id === id && slot.replace === replace

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex max-w-[462px] shrink-0 gap-2 py-2">
        <div className="relative min-w-0 flex-1">
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-2 left-[11px] size-4 text-ink opacity-60"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setConflict(undefined)
              setQuery(event.target.value)
            }}
            placeholder="Search shortcuts or press keys"
            aria-label="Search shortcuts"
            className="bg-paper-raised pl-[34px]"
          />
        </div>
        <Button
          variant="outline"
          className="px-3 font-medium"
          disabled={Object.keys(overrides).length === 0}
          reason="Nothing to reset · every shortcut is the default"
          onClick={() => {
            setChoosing(undefined)
            setConflict(undefined)
            writeKeybindOverrides({})
          }}
        >
          Reset all
        </Button>
      </div>
      <div
        ref={list}
        className="scroll-rounded -mr-3 -ml-2 min-h-0 flex-1 overflow-y-auto pt-1 pl-2 [--scroll-inset:0px]"
      >
        <p id={removesId} hidden>
          Backspace removes it
        </p>
        <div className="max-w-[462px] max-sm:pr-3">
          {categories.map((category, index) => (
            <section key={category} aria-label={category}>
              <h3
                className={cn(
                  "px-2 pb-1 text-meta text-ink-2",
                  index === 0 ? "pt-2" : "pt-4"
                )}
              >
                {category}
              </h3>
              <ul>
                {commands
                  .filter((command) => command.category === category)
                  .map(({ id, label }) => {
                    const chords = registry.keybinds(id)
                    const changed = id in overrides
                    const was = keysOf(defaults.keybinds(id))
                    const disputed = conflict?.id === id ? conflict : undefined
                    const slot = (replace?: Chord) =>
                      isAt(choosing, id, replace) ? (
                        <Recorder
                          key="choosing"
                          label={label}
                          onChord={chosen}
                          onCancel={() => finish({ id, replace })}
                          onLeave={() => setChoosing(undefined)}
                        />
                      ) : isAt(conflict, id, replace) ? (
                        // Held here until it is settled whose it is.
                        <Kbd
                          key="choosing"
                          size="lg"
                          className={cn(CHOOSING, "px-[7px]")}
                        >
                          {format(conflict!.chord)}
                        </Kbd>
                      ) : null
                    const adding = slot()
                    return (
                      <li key={id} data-command={id}>
                        <div
                          className={cn(
                            "group/row relative flex h-9 items-center gap-1.5 rounded-sm px-2 focus-within:bg-ink/4 hover:bg-ink/4",
                            disputed && "bg-ink/4"
                          )}
                        >
                          <span className="truncate text-label">{label}</span>
                          {changed && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <ChangedDot
                                  label={`Changed from ${was}`}
                                  className="size-[5px]"
                                />
                              </TooltipTrigger>
                              <TooltipContent>
                                Changed from {was}
                              </TooltipContent>
                            </Tooltip>
                          )}
                          <span className="flex-1" />
                          {changed && (
                            <IconButton
                              size="icon-xs"
                              label={`Reset to ${was}`}
                              aria-label={`Reset to ${was} for ${label}`}
                              onClick={() => {
                                focusNext.current = slotName(
                                  id,
                                  defaults.keybinds(id)[0]
                                )
                                setConflict(undefined)
                                writeKeybindOverrides(
                                  resetCommand(defaults, overrides, id)
                                )
                              }}
                              className="size-5.5 rounded-[4px]"
                            >
                              <ArrowCounterClockwiseIcon className="opacity-70" />
                            </IconButton>
                          )}
                          {chords.map(
                            (chord) =>
                              slot(chord) ?? (
                                <button
                                  key={chord}
                                  type="button"
                                  data-slot-name={slotName(id, chord)}
                                  aria-label={`Change ${format(chord)} for ${label}`}
                                  aria-describedby={removesId}
                                  onClick={() => begin({ id, replace: chord })}
                                  onKeyDown={(event) => {
                                    if (
                                      event.key !== "Backspace" &&
                                      event.key !== "Delete"
                                    )
                                      return
                                    event.preventDefault()
                                    remove(id, chord)
                                  }}
                                  className="group/key relative z-1 flex shrink-0 rounded-[4px]"
                                >
                                  <Kbd
                                    size="lg"
                                    className={cn(
                                      KEY,
                                      "group-hover/key:border-ink-3 group-hover/key:bg-ink/10 group-hover/key:text-ink"
                                    )}
                                  >
                                    {format(chord)}
                                  </Kbd>
                                </button>
                              )
                          )}
                          {chords.length === 0 && !adding && (
                            <span className="text-meta text-ink-2">
                              No shortcut
                            </span>
                          )}
                          {adding}
                          {choosing?.id !== id &&
                            !disputed && (
                              // Out of sight and of the way until the row is
                              // under the hand, but within reach of Tab.
                              <span className="absolute right-2 opacity-0 group-focus-within/row:static group-focus-within/row:opacity-100 group-hover/row:static group-hover/row:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:opacity-100">
                                <IconButton
                                  size="icon-xs"
                                  label={
                                    chords.length > 0
                                      ? "Add another shortcut"
                                      : "Add a shortcut"
                                  }
                                  aria-label={`Add a shortcut for ${label}`}
                                  data-slot-name={slotName(id)}
                                  onClick={() => begin({ id })}
                                  className="size-5.5 rounded-[4px] border border-dashed border-hairline text-ink-2"
                                >
                                  <span className="pb-[3px] text-label leading-none font-normal">
                                    +
                                  </span>
                                </IconButton>
                              </span>
                            )}
                        </div>
                        {disputed && (
                          <ConflictChoice
                            chord={format(disputed.chord)}
                            owner={disputed.owner}
                            gives={disputed.replace && format(disputed.replace)}
                            onChoose={(mode) =>
                              commit(disputed, disputed.chord, mode)
                            }
                            onCancel={() => finish(disputed)}
                          />
                        )}
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
          {categories.length === 0 && (
            <p className="px-2 py-3 text-label text-ink-2">
              No shortcuts match “{query}”.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Waits for the key a command is to have. Keys pressed here are the key being
 * chosen: they reach neither the window's shortcuts nor the dialog, which has
 * Escape cancel the choice before it would close.
 */
function Recorder({
  label,
  onChord,
  onCancel,
  onLeave,
}: {
  label: string
  onChord(chord: Chord): void
  onCancel(): void
  onLeave(): void
}) {
  // The modifier pressed alone since this began, so a key already held when it
  // did cannot be recorded by being let go.
  const lone = useRef<string>(undefined)

  const onKeyDown = (event: KeyboardEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    const key = normaliseKey(event.key)
    // A modifier alone is a chord too (hold-to-use), but only once it is let
    // go without another key having joined it.
    if ((MODIFIERS as readonly string[]).includes(key)) {
      lone.current = chordFromEvent(event) === key ? key : undefined
      return
    }
    lone.current = undefined
    onChord(chordFromEvent(event))
  }
  const onKeyUp = (event: KeyboardEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const key = normaliseKey(event.key)
    if (lone.current === key) onChord(key)
    lone.current = undefined
  }

  return (
    <button
      autoFocus
      type="button"
      aria-label={`Press keys for ${label}. Escape cancels`}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={onLeave}
      onClick={onCancel}
      className={cn(
        CHOOSING,
        "relative z-1 flex shrink-0 items-center gap-2 px-2.5 text-meta"
      )}
    >
      Press keys
      <KeyHint keys="Esc">Cancel</KeyHint>
    </button>
  )
}

/** Whose a key is to be, under the row that asked for one already taken. */
function ConflictChoice({
  chord,
  owner,
  gives,
  onChoose,
  onCancel,
}: {
  chord: string
  owner: string
  /** The key the row would give for it, if it had one. */
  gives?: string
  onChoose(mode: RebindMode): void
  onCancel(): void
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" })
  }, [])
  return (
    <Alert ref={panel} variant="destructive" className="gap-2.5">
      <div className="flex gap-2 leading-4">
        <WarningIcon className="text-ink" />
        <p>
          {chord} is already the shortcut for {owner}.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 pl-6">
        {gives && (
          <Button
            autoFocus
            size="sm"
            className="px-3"
            onClick={() => onChoose("swap")}
          >
            Swap: {short(owner)} gets {gives}
          </Button>
        )}
        <Button
          autoFocus={!gives}
          size="sm"
          variant="outline"
          className="bg-paper-raised px-3 font-medium not-aria-disabled:hover:border-ink-3 not-aria-disabled:hover:bg-paper"
          onClick={() => onChoose("reassign")}
        >
          Take it from {short(owner)}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="px-[9px] font-medium"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </Alert>
  )
}
