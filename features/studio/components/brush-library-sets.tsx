"use client"

import { type ReactNode, useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldNote } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { MAX_SET_NAME_LENGTH } from "@/convex/lib/brush"
import { cn } from "@/lib/utils"

import type { LibrarySet } from "../lib/library-sets"

const ROW =
  "group/row flex w-full shrink-0 items-center justify-between gap-3 rounded-md px-3 text-left text-label hover:bg-ink/6 active:bg-ink/10"

/**
 * The library's sets, one of them open. A search looks in all of them, so
 * while there is one none is the one open and none can be opened.
 */
export function LibrarySets<Kind>({
  sets,
  open,
  searching,
  compact,
  awaited,
  onOpen,
  onDrop,
  children,
}: {
  sets: readonly LibrarySet<Kind>[]
  /** The key of the one that is open. */
  open: string
  searching: boolean
  /** Closer together, for the report under them to be read whole. */
  compact: boolean
  /**
   * How many of the artist's sets to hold a place for while they are read, or
   * null once they are. No set's count is known before then.
   */
  awaited: number | null
  onOpen(key: string): void
  /** Takes the brush being dragged into a set; absent while there is none. */
  onDrop?: (set: LibrarySet<Kind>) => void
  /** What makes another. */
  children: ReactNode
}) {
  const [over, setOver] = useState<string | null>(null)
  return (
    <div
      role="group"
      aria-label="Sets"
      className={cn("flex flex-col", !compact && "gap-0.5")}
    >
      {sets.map((set) => {
        const takes = onDrop && set.own
        const holds =
          awaited !== null
            ? "still loading"
            : `${set.count} ${set.count === 1 ? "brush" : "brushes"}`
        return (
          <button
            key={set.key}
            type="button"
            data-testid={`brush-set-${set.key}`}
            aria-label={`${set.name}, ${holds}`}
            aria-pressed={set.key === open && !searching}
            disabled={searching}
            data-over={(takes && over === set.key) || undefined}
            onClick={() => onOpen(set.key)}
            onDragOver={(event) => {
              if (!takes) return
              event.preventDefault()
              setOver(set.key)
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(event) => {
              setOver(null)
              if (!takes) return
              event.preventDefault()
              onDrop(set)
            }}
            className={cn(
              ROW,
              compact ? "h-8" : "h-9",
              set.key === open && "font-medium",
              "disabled:pointer-events-none disabled:text-ink-3 aria-pressed:bg-ink/8 data-over:bg-ink/10"
            )}
          >
            <span className="truncate">{set.name}</span>
            {awaited !== null ? (
              <Skeleton className="h-2.5 w-4 shrink-0 rounded-[5px]" />
            ) : (
              <span className="text-meta font-normal text-ink-2 tabular-nums group-disabled/row:text-ink-3">
                {set.count}
              </span>
            )}
          </button>
        )
      })}
      {Array.from({ length: awaited ?? 0 }, (_, at) => (
        <div
          key={at}
          data-testid="brush-set-place"
          className={cn(
            "flex shrink-0 items-center px-3",
            compact ? "h-8" : "h-9"
          )}
        >
          <Skeleton className="h-2.5 w-18 rounded-[5px]" />
        </div>
      ))}
      {children}
    </div>
  )
}

/** "New set…", and in its place the name it asks for. */
export function NewSet({
  naming,
  compact,
  taken,
  onNaming,
  onAdd,
}: {
  naming: boolean
  compact: boolean
  /** Whether a name is one of the library's own. */
  taken(name: string): boolean
  onNaming(): void
  onAdd(name: string): void
}) {
  const id = useId()
  const [name, setName] = useState("")
  if (!naming)
    return (
      <button
        type="button"
        data-new-set
        onClick={() => {
          setName("")
          onNaming()
        }}
        className={cn(ROW, compact ? "h-8" : "h-9", "text-ink-2")}
      >
        New set…
      </button>
    )
  const blank = !name.trim()
  const clash = taken(name)
  return (
    <form
      className="px-3 pt-2.5 text-meta leading-4.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!blank && !clash) onAdd(name)
      }}
    >
      <label htmlFor={id} className="font-medium">
        New set
      </label>
      <Input
        id={id}
        autoFocus
        value={name}
        placeholder="Set name"
        maxLength={MAX_SET_NAME_LENGTH}
        autoComplete="off"
        aria-invalid={clash}
        aria-describedby={`${id}-note`}
        className="mt-1.75 h-8.5 text-meta"
        onChange={(event) => setName(event.target.value)}
      />
      <FieldNote
        id={`${id}-note`}
        className="mt-1.5 min-h-9"
        help={blank && "Enter a name to add a set."}
        error={
          clash && (
            <>
              This name belongs to a{" "}
              <span className="whitespace-nowrap">built-in</span> set.
            </>
          )
        }
      />
      <Button
        type="submit"
        disabled={blank || clash}
        className="mt-2.5 w-full text-meta max-md:h-8"
      >
        Add set
      </Button>
    </form>
  )
}

/** How the next presets from Krita come in. It keeps its value from one to the next. */
export function AdaptOption({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean
  disabled: boolean
  onChange(checked: boolean): void
}) {
  const id = useId()
  return (
    <div className="group/adapt flex gap-2 pl-3 text-meta leading-4.5">
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        aria-describedby={`${id}-help`}
        onCheckedChange={(next) => onChange(next === true)}
        className="mt-px"
      />
      <div>
        <label
          htmlFor={id}
          className="block max-w-30 font-medium group-has-disabled/adapt:text-ink-3"
        >
          Adapt Krita presets to watercolour
        </label>
        <p id={`${id}-help`} className="mt-1.5 text-ink-2">
          Uses Velura fluid defaults, not the source simulation. Krita presets
          only.
        </p>
      </div>
    </div>
  )
}
