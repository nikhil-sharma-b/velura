"use client"

import { TrashIcon, XIcon } from "@phosphor-icons/react"
import { useEffect, useRef, useState } from "react"

import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"

import type { PaletteRecord, PaletteStore } from "../lib/palette-store"
import { Swatch, SwatchRow } from "./swatch"

/**
 * One palette: its name, which a press opens for typing, over its colours in
 * the order they were put in. They are dragged to another place in the row.
 */
export function PaletteSection({
  palette,
  store,
  currentHex,
  onPick,
  onRun,
  startNamed,
}: {
  palette: PaletteRecord
  store: PaletteStore
  currentHex: string
  onPick(hex: string): void
  onRun(work: Promise<unknown>): void
  /** True for a palette just created, which opens waiting for its name. */
  startNamed: boolean
}) {
  const [dragging, setDragging] = useState<number | null>(null)
  const [name, setName] = useState(palette.name)
  const [editing, setEditing] = useState(startNamed)
  // The palette appears in the list before `create` resolves with its id, so
  // this section usually mounts a moment before it is told it is the new one.
  const [wasNamed, setWasNamed] = useState(startNamed)
  if (startNamed !== wasNamed) {
    setWasNamed(startNamed)
    if (startNamed) setEditing(true)
  }
  // Adjusting state during render rather than in an effect: React re-runs this
  // component before touching the DOM, so the field never paints a stale name.
  const [lastName, setLastName] = useState(palette.name)
  if (lastName !== palette.name) {
    setLastName(palette.name)
    setName(palette.name)
  }

  // A new one is last, which in a long list is out of sight. Its field takes
  // the focus and so is scrolled to; its colours are under that.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (startNamed) section.current?.scrollIntoView({ block: "nearest" })
  }, [startNamed])

  return (
    <section
      ref={section}
      className="flex shrink-0 flex-col gap-2"
      data-testid={`palette-${palette.name}`}
    >
      <div className="flex h-6 items-center gap-2">
        {editing ? (
          <Input
            autoFocus
            aria-label="Palette name"
            value={name}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => {
              setEditing(false)
              if (!name.trim()) setName(palette.name)
              else if (name !== palette.name)
                onRun(store.rename(palette.id, name))
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur()
              if (event.key === "Escape") {
                event.preventDefault()
                setName(palette.name)
                setEditing(false)
              }
            }}
            className="h-6 border-ink bg-transparent px-2 outline-none enabled:hover:border-ink"
          />
        ) : (
          <>
            <button
              type="button"
              // A single click, so the name is reachable by keyboard too: a
              // palette the spec calls named must be nameable without a mouse.
              onClick={() => setEditing(true)}
              aria-label={`Rename ${palette.name}`}
              className="min-w-0 truncate rounded-xs text-label leading-4 text-ink"
            >
              {palette.name}
            </button>
            <IconButton
              size="icon-xs"
              label="Delete"
              aria-label={`Delete ${palette.name}`}
              onClick={() => onRun(store.remove(palette.id))}
              className="ml-auto"
            >
              <TrashIcon className="size-5" />
            </IconButton>
          </>
        )}
      </div>
      <SwatchRow>
        {palette.colors.map((hex, index) => (
          <div key={`${hex}-${index}`} className="group/swatch relative">
            <Swatch
              hex={hex}
              label={`${palette.name} colour ${index + 1}, ${hex}`}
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
                  onRun(store.reorder(palette.id, dragging, index))
                setDragging(null)
              }}
              onClick={() => onPick(hex)}
              // A ring 30 across round the 24 of the colour.
              className="group-hover/swatch:outline-[1.5px] group-hover/swatch:outline-offset-[1.5px] group-hover/swatch:outline-picker-hover"
            />
            <IconButton
              label="Remove"
              aria-label={`Remove ${hex}`}
              onClick={() => onRun(store.removeColorAt(palette.id, index))}
              // Out of the way until the swatch is reached for, but never out
              // of the DOM: a keyboard can still tab to it, and focus reveals
              // it. It takes no more than it is drawn at, as the rest is the
              // swatch.
              className="pointer-events-none! absolute -top-1.5 left-4 size-4 rounded-full border-[1.5px] border-paper-raised bg-ink text-paper-raised opacity-0 transition-opacity group-hover/swatch:pointer-events-auto! group-hover/swatch:opacity-100 after:hidden not-aria-disabled:hover:bg-ink focus-visible:pointer-events-auto! focus-visible:opacity-100 not-aria-disabled:active:bg-ink"
            >
              <XIcon weight="bold" className="size-2" />
            </IconButton>
          </div>
        ))}
        <IconButton
          size="icon-xs"
          label="Add current colour"
          aria-label={`Add current colour to ${palette.name}`}
          onClick={() => onRun(store.addColor(palette.id, currentHex))}
          className="rounded-full border-dashed border-ink-3 pb-[3px] text-[15px] leading-none text-ink-2 after:size-8"
        >
          +
        </IconButton>
      </SwatchRow>
    </section>
  )
}
