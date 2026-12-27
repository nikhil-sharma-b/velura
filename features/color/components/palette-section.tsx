"use client"

import { DotsThreeIcon, XIcon } from "@phosphor-icons/react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { lastInputWasPointer } from "@/lib/input-modality"

import type { PaletteChange } from "../lib/palette-change"
import type { PaletteRecord } from "../lib/palette-store"
import { Swatch, SwatchPlaces, SwatchRow } from "./swatch"

/**
 * One palette: its name, which a press opens for typing, over its colours in
 * the order they were put in. They are dragged to another place in the row.
 */
export function PaletteSection({
  palette,
  currentHex,
  onPick,
  onChange,
  onDelete,
  startNamed,
}: {
  palette: PaletteRecord
  currentHex: string
  onPick(hex: string): void
  /** Resolves with whether the change went through. */
  onChange(change: PaletteChange): Promise<boolean>
  /** Asks whether to delete the palette. */
  onDelete(): void
  /** True for a palette just created, which opens waiting for its name. */
  startNamed: boolean
}) {
  const [dragging, setDragging] = useState<number | null>(null)
  const [editing, setEditing] = useState(startNamed)
  // The palette appears in the list before `create` resolves with its id, so
  // this section usually mounts a moment before it is told it is the new one.
  const [wasNamed, setWasNamed] = useState(startNamed)
  if (startNamed !== wasNamed) {
    setWasNamed(startNamed)
    if (startNamed) setEditing(true)
  }

  // A new one is last, which in a long list is out of sight. Its field takes
  // the focus and so is scrolled to; its colours are under that.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (startNamed) section.current?.scrollIntoView({ block: "nearest" })
  }, [startNamed])

  // Done with by a key, the field hands the focus back to the name.
  const nameButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editing)
  useEffect(() => {
    if (
      wasEditing.current &&
      !editing &&
      !lastInputWasPointer() &&
      document.activeElement === document.body
    )
      nameButton.current?.focus()
    wasEditing.current = editing
  }, [editing])

  // What was picked in the menu, which has to be gone, and done with the
  // focus, before a field or a dialog takes it.
  const picked = useRef<(() => void) | null>(null)

  const removing = useRef(new Set<string>())
  const remove = (index: number) => {
    // A palette may hold a colour twice. Pressed again before the first press
    // has landed, this would take out the other one as well.
    const hex = palette.colors[index]
    if (removing.current.has(hex)) return
    removing.current.add(hex)
    void onChange({ kind: "remove", palette, index }).then(() =>
      removing.current.delete(hex)
    )
  }
  // A colour taken out by a key had the focus. The one after it takes its place
  // in the row, focus and all; with none after it, the one before does, or the
  // button that adds one. React says nothing of a blur it causes itself.
  const hadFocus = useRef(false)
  useLayoutEffect(() => {
    if (
      hadFocus.current &&
      !lastInputWasPointer() &&
      document.activeElement === document.body
    )
      section.current
        ?.querySelector<HTMLElement>(
          ':scope [role="group"] button:not([tabindex="-1"])'
        )
        ?.focus()
  }, [palette.colors.length])

  return (
    <section
      ref={section}
      className="flex shrink-0 flex-col gap-2"
      data-testid={`palette-${palette.name}`}
      onFocus={() => (hadFocus.current = true)}
      onBlur={() => (hadFocus.current = false)}
    >
      <div className="flex h-6 items-center gap-2">
        {editing ? (
          <NameField
            name={palette.name}
            onRename={(name) =>
              void onChange({ kind: "rename", palette, name })
            }
            onDone={() => setEditing(false)}
          />
        ) : (
          <>
            <button
              ref={nameButton}
              type="button"
              // A single click, so the name is reachable by keyboard too: a
              // palette the spec calls named must be nameable without a mouse.
              onClick={() => setEditing(true)}
              aria-label={`Rename ${palette.name}`}
              // Out to the left by its padding, which is the ring's room.
              className="-ml-1 h-6 min-w-0 truncate rounded-sm px-1 text-label leading-4 text-ink"
            >
              {palette.name}
            </button>
            {/* Not modal: a stroke closes this and the picker, and lands. */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <IconButton
                  size="icon-xs"
                  label="Palette options"
                  aria-label={`Palette options for ${palette.name}`}
                  className="ml-auto"
                >
                  <DotsThreeIcon className="size-5" />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                // 8 clear of the picker, with Rename beside the button.
                side="right"
                sideOffset={25}
                alignOffset={-14}
                className="w-42 min-w-0"
                onCloseAutoFocus={(event) => {
                  if (lastInputWasPointer()) event.preventDefault()
                  picked.current?.()
                  picked.current = null
                }}
              >
                <DropdownMenuItem
                  onSelect={() => (picked.current = () => setEditing(true))}
                >
                  Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => (picked.current = onDelete)}
                >
                  Delete palette…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
      <SwatchRow
        aria-label={`${palette.name} colours`}
        colors={palette.colors}
        swatch={(hex, index, tabIndex) => (
          // By its place, so that a colour taking another's keeps the focus.
          <div key={index} className="group/swatch relative">
            <Tooltip>
              {/* For the focus alone: under a pointer it is the badge that
                  removes, and has the tooltip. */}
              <TooltipTrigger
                asChild
                onPointerMove={(event) => event.preventDefault()}
              >
                <Swatch
                  hex={hex}
                  label={`${palette.name} colour ${index + 1}, ${hex}`}
                  tabIndex={tabIndex}
                  aria-keyshortcuts="Backspace Delete"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move"
                    event.dataTransfer.setData("text/plain", hex)
                    setDragging(index)
                  }}
                  onDragEnd={() => setDragging(null)}
                  onDragOver={(event) => {
                    if (dragging === null) return
                    event.preventDefault()
                    event.dataTransfer.dropEffect = "move"
                  }}
                  onDrop={(event) => {
                    if (dragging === null) return
                    event.preventDefault()
                    if (dragging !== index)
                      void onChange({
                        kind: "reorder",
                        palette,
                        from: dragging,
                        to: index,
                      })
                    setDragging(null)
                  }}
                  onClick={() => onPick(hex)}
                  onKeyDown={(event) => {
                    if (event.key !== "Backspace" && event.key !== "Delete")
                      return
                    // The canvas has a use for these keys too.
                    event.preventDefault()
                    // Held down, it would go on to empty the palette.
                    if (!event.repeat) remove(index)
                  }}
                  // A ring 30 across round the 24 of the colour.
                  className="not-focus-visible:group-hover/swatch:outline-[1.5px] not-focus-visible:group-hover/swatch:outline-offset-[1.5px] not-focus-visible:group-hover/swatch:outline-picker-hover"
                />
              </TooltipTrigger>
              {/* Clear of the ring and the badge. */}
              <TooltipContent sideOffset={12}>
                {removeLabel(palette)} <Kbd>⌫</Kbd>
              </TooltipContent>
            </Tooltip>
            <IconButton
              label={removeLabel(palette)}
              shortcut={<Kbd>⌫</Kbd>}
              aria-label={`Remove ${hex}`}
              // The keyboard has the key, on the swatch itself.
              tabIndex={-1}
              onClick={() => remove(index)}
              // Out of the way until the swatch is reached for. It takes no
              // more than it is drawn at, as the rest is the swatch.
              className="pointer-events-none! absolute -top-1.5 left-4 size-4 rounded-full border-[1.5px] border-paper-raised bg-ink text-paper-raised opacity-0 transition-opacity group-hover/swatch:pointer-events-auto! group-hover/swatch:opacity-100 group-has-focus-visible/swatch:pointer-events-auto! group-has-focus-visible/swatch:opacity-100 after:hidden not-aria-disabled:hover:bg-ink not-aria-disabled:active:bg-ink"
            >
              <XIcon weight="bold" className="size-2" />
            </IconButton>
          </div>
        )}
      >
        <IconButton
          size="icon-xs"
          label="Add current colour"
          aria-label={`Add current colour to ${palette.name}`}
          onClick={() =>
            void onChange({ kind: "add", palette, hex: currentHex })
          }
          className="rounded-full border-dashed border-ink-3 pb-[3px] text-[15px] leading-none text-ink-2 after:size-8"
        >
          +
        </IconButton>
      </SwatchRow>
    </section>
  )
}

/** The palette's name being typed, which Enter or leaving the field keeps. */
function NameField({
  name,
  onRename,
  onDone,
}: {
  name: string
  onRename(name: string): void
  onDone(): void
}) {
  // A rename may land while this is open, one of the artist's own or from
  // another device. Left as it was opened, the field does not undo it.
  const [opened] = useState(name)
  return (
    <Input
      autoFocus
      aria-label="Palette name"
      defaultValue={opened}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => {
        onDone()
        const typed = event.target.value.trim()
        if (typed && typed !== opened) onRename(typed)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          // The focus goes back to the name, which this same press would open
          // again.
          event.preventDefault()
          event.currentTarget.blur()
        }
        if (event.key === "Escape") {
          event.preventDefault()
          onDone()
        }
      }}
      className="h-6 border-ink bg-transparent px-2 outline-none enabled:hover:border-ink"
    />
  )
}

const removeLabel = ({ name }: PaletteRecord) => `Remove from ${name}`

/** The place of a palette still being read, with room for its controls. */
export function PalettePlace({ colors }: { colors: number }) {
  return (
    <div className="group/place flex shrink-0 flex-col gap-2">
      <div className="flex h-6 items-center">
        <Skeleton className="h-2.5 w-14 rounded-[5px] group-even/place:w-10" />
      </div>
      <SwatchPlaces count={colors}>
        <div className="size-6" />
      </SwatchPlaces>
    </div>
  )
}
