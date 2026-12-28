"use client"

import { DotsThreeIcon, StarIcon } from "@phosphor-icons/react"
import { type DragEvent, useEffect, useRef } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import type { Brush } from "@/engine/brush/brush"
import type { VectorBrush } from "@/engine/brush/vector-brush"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import type { LibraryBrush } from "../lib/brush-shelf"
import { BrushPreview } from "./brush-preview"

/** What a card's menu can do to its brush, beyond picking it. */
export type CardActions = {
  star(favourite: boolean): void
  duplicate(): void
  /** The rest are for the artist's own brushes. */
  startRename(): void
  /** With no name, the brush keeps the one it had. */
  rename(name: string | null): void
  move(set: string): void
  remove(): void
  /** Only a vector brush is edited from here. */
  edit?: () => void
}

/**
 * One brush in the library, told by the stroke it draws. The card is the
 * button that picks it; its star and its menu lie over it and show for the
 * hand or the keyboard that is on it.
 */
export function LibraryCard<Kind extends Brush | VectorBrush>({
  entry,
  current,
  favourite,
  targets,
  renaming,
  onPick,
  actions,
  drag,
}: {
  entry: LibraryBrush<Kind>
  /** The one in the hand. */
  current: boolean
  favourite: boolean
  /** The artist's other sets, by name. */
  targets: readonly string[]
  renaming: boolean
  onPick(): void
  actions: CardActions
  /** Absent where the brush cannot be put anywhere else. */
  drag?: {
    onDragStart(event: DragEvent): void
    onDragEnd(): void
    onDrop(event: DragEvent): void
  }
}) {
  const card = useRef<HTMLButtonElement>(null)
  /** What a menu item asked for that waits until the menu has let go of the focus. */
  const next = useRef<(() => void) | null>(null)
  const { name, brush, builtin } = entry

  // The name's field took the focus from the card, and hands it back.
  const wasRenaming = useRef(false)
  useEffect(() => {
    if (
      wasRenaming.current &&
      !renaming &&
      document.activeElement === document.body
    )
      card.current?.focus()
    wasRenaming.current = renaming
  }, [renaming])

  const starLabel = favourite ? "Remove from Favourites" : "Add to Favourites"
  return (
    <div
      data-testid={`brush-${entry.id}`}
      draggable={!!drag && !renaming}
      {...drag}
      onDragOver={(event) => {
        if (drag) event.preventDefault()
      }}
      className={cn(
        "group/card relative h-27 rounded-lg border transition-colors duration-tooltip",
        current
          ? "border-transparent bg-brush-current [--placeholder:var(--brush-preview-active)]"
          : "border-hairline hover:bg-brush-hover hover:[--placeholder:var(--brush-preview-active)] has-aria-expanded:bg-brush-hover has-aria-expanded:[--placeholder:var(--brush-preview-active)]"
      )}
    >
      <button
        ref={card}
        type="button"
        aria-label={`Paint with ${name}`}
        aria-pressed={current}
        onClick={onPick}
        className={cn(
          "absolute -inset-px flex flex-col items-start rounded-lg px-3.75 pt-3.75 text-left text-label",
          current && "font-medium"
        )}
      >
        <BrushPreview
          place="card"
          brush={brush}
          className="h-9 w-full shrink-0"
        />
        {!renaming && (
          <span className="mt-3 w-full truncate leading-5 group-focus-within/card:pr-15 group-hover/card:pr-15 group-has-aria-expanded/card:pr-15 [@media(hover:none)]:pr-15">
            {name}
          </span>
        )}
      </button>
      {renaming ? (
        <Input
          autoFocus
          defaultValue={name}
          maxLength={100}
          aria-label={`Name of ${name}`}
          className="absolute inset-x-1.25 bottom-3.25 w-auto"
          onFocus={(event) => event.currentTarget.select()}
          onBlur={(event) => {
            const typed = event.target.value.trim()
            actions.rename(typed && typed !== name ? typed : null)
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            // The focus goes back to the card, which this same press would pick.
            event.preventDefault()
            event.currentTarget.blur()
          }}
        />
      ) : (
        <div className="absolute right-2.5 bottom-4.5 flex opacity-0 group-focus-within/card:opacity-100 group-hover/card:opacity-100 has-aria-expanded:opacity-100 [@media(hover:none)]:opacity-100">
          <IconButton
            label={starLabel}
            aria-label={`${starLabel}: ${name}`}
            size="icon-sm"
            onClick={() => actions.star(!favourite)}
          >
            <StarIcon
              weight={favourite ? "fill" : undefined}
              className="size-5"
            />
          </IconButton>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                label="More"
                aria-label={`More for ${name}`}
                size="icon-sm"
              >
                <DotsThreeIcon className="size-5" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-50"
              onCloseAutoFocus={(event) => {
                // The pointer has moved on, and the card would stay lit.
                if (lastInputWasPointer()) event.preventDefault()
                next.current?.()
                next.current = null
              }}
            >
              <DropdownMenuItem onSelect={() => actions.star(!favourite)}>
                {starLabel}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={actions.duplicate}>
                Duplicate
              </DropdownMenuItem>
              {!builtin && (
                <>
                  <DropdownMenuItem
                    onSelect={() => (next.current = actions.startRename)}
                  >
                    Rename
                  </DropdownMenuItem>
                  {actions.edit && (
                    <DropdownMenuItem
                      onSelect={() => (next.current = actions.edit ?? null)}
                    >
                      Edit…
                    </DropdownMenuItem>
                  )}
                  {targets.length === 0 ? (
                    <DropdownMenuItem
                      disabled
                      reason={
                        <span className="-ml-4 text-meta">No other set</span>
                      }
                      tip="This is your only set · make another with New set…"
                    >
                      Move to set…
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        Move to set…
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="max-h-(--radix-dropdown-menu-content-available-height) max-w-60 overflow-y-auto">
                        {targets.map((set) => (
                          <DropdownMenuItem
                            key={set}
                            onSelect={() => actions.move(set)}
                          >
                            <span className="truncate">{set}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => (next.current = actions.remove)}
                  >
                    Delete…
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  )
}
