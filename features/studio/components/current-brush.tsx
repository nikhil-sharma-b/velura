"use client"

import {
  CaretDownIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "@phosphor-icons/react"
import { useEffect, useId, useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconButton as KeyedIconButton } from "@/components/ui/icon-button"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { Popover } from "@/components/ui/popover"
import type { Engine, EngineCommand, EngineSnapshot, Tool } from "@/engine"
import type { Brush } from "@/engine/brush/brush"
import { type EraserKind, eraserBrush } from "@/engine/brush/eraser"
import type { VectorBrush } from "@/engine/brush/vector-brush"
import { lastInputWasPointer } from "@/lib/input-modality"
import { cn } from "@/lib/utils"

import { brushCommand, isBrushEdited } from "../lib/brush-draft"
import { BUILTIN_SET, brushShelf, searchShelf } from "../lib/brush-shelf"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { studioImport } from "../lib/texture-import"
import { homeSet, vectorBrushShelf } from "../lib/vector-brush-shelf"
import type {
  VectorBrushLibrary as VectorBrushLibraryState,
  VectorBrushStore,
} from "../lib/vector-brush-store"
import { BrushLibrary } from "./brush-library"
import { BrushPreview } from "./brush-preview"
import { IconButton } from "./icon-button"
import { VectorBrushLibrary } from "./vector-brush-library"

/** One row of the picker, and the edge of the list it is in. */
const ROW =
  "flex w-full shrink-0 items-center gap-4 rounded-md px-3 text-left text-label hover:bg-brush-hover active:bg-brush-current aria-pressed:bg-brush-current"

/**
 * An eraser's tips, drawn at one width whatever its size and opacity are set
 * to: the dot beside them says those, and a tip is told by its ends.
 */
const ERASERS = (["solid", "pressure"] as const).map((kind) => ({
  kind,
  hint: kind === "solid" ? "Same width at any pressure" : "Wider as you press",
  row: eraserBrush(kind, 3.2),
  pill: eraserBrush(kind, 2),
}))

export type CurrentBrushProps = {
  engine: Pick<
    Engine,
    "dispatch" | "patternBrushFromSelection" | "scatterBrushFromSelection"
  >
  snapshot: Pick<
    EngineSnapshot,
    "brush" | "eraser" | "tool" | "vectorBrush" | "vectorSelection"
  >
  /** The layer in hand holds shapes, and it is they that would be marked. */
  onVectorLayer: boolean
  open: Pick<OpenPanels, "brushPicker">
  setOpen: SetPanelOpen<"brushPicker">
  library: BrushLibraryState
  brushStore: BrushStore
  /** The brush as it was last saved, which the one in the hand may be ahead of. */
  savedBrush: Brush
  onSavedBrush(brush: Brush): void
  vectorBrushLibrary: VectorBrushLibraryState
  vectorBrushStore: VectorBrushStore
}

/**
 * What the tool in the hand marks with, and the way to another: a short list
 * above the edge, and the whole library from its last row. The brush, vector
 * brush and eraser are chosen from one button in one place, so a key that
 * changes the tool leaves the focus where it was and nothing beside it moves.
 */
export function CurrentBrush({
  engine,
  snapshot,
  onVectorLayer,
  open,
  setOpen,
  library,
  brushStore,
  savedBrush,
  onSavedBrush,
  vectorBrushLibrary,
  vectorBrushStore,
}: CurrentBrushProps) {
  const { brush, eraser, tool, vectorBrush, vectorSelection } = snapshot
  const kind =
    tool === "eraser"
      ? "eraser"
      : tool === "pressure" || onVectorLayer
        ? "vector"
        : "paint"
  /** What is being searched for, and among which brushes. */
  const [search, setSearch] = useState<{ kind: string; query: string } | null>(
    null
  )
  // Another kind's search went with its list, when the tool changed.
  const query = search?.kind === kind ? search.query : null
  const setQuery = (next: string | null) =>
    setSearch(next === null ? null : { kind, query: next })
  const searching = query !== null
  /**
   * The full library. A dialog, so it is no edge's to put away, and it stays
   * the one it was while it fades.
   */
  const [browsing, setBrowsing] = useState<{
    kind: "paint" | "vector"
    open: boolean
  }>({ kind: "paint", open: false })
  const trigger = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLDivElement>(null)
  const paintSets = useMemo(
    () => brushShelf(library.brushes),
    [library.brushes]
  )
  const vectorSets = useMemo(
    () =>
      vectorBrushShelf(vectorBrushLibrary.brushes).map((set) => ({
        name: set.name,
        brushes: set.brushes.map((each) => ({
          id: each.id,
          name: each.name,
          brush: each,
        })),
      })),
    [vectorBrushLibrary.brushes]
  )

  // A search that ends, or a tool that brings its own list, can take what had
  // the focus with it. The picker has it then, to hand back as it closes.
  useEffect(() => {
    if (open.brushPicker && document.activeElement === document.body)
      picker.current?.focus()
  }, [open.brushPicker, kind, searching])

  const send = (command: EngineCommand) => void engine.dispatch(command)
  /** Picking a brush is asking to mark with it, whatever was in the hand. */
  const takeUp = (wanted: Tool) => {
    if (tool !== wanted) send({ type: "setTool", tool: wanted })
  }
  const hold = (next: Brush) => {
    send(brushCommand(next))
    onSavedBrush(next)
  }
  const pickPaint = (next: Brush) => {
    hold(next)
    takeUp("brush")
  }
  const pickVector = (next: VectorBrush) => {
    send({ type: "setVectorBrush", brush: next })
    // Another tool would let go of the shapes that are selected, and the brush
    // may be meant for them: the library applies it.
    if (vectorSelection.length === 0) takeUp("pressure")
  }
  const close = () => setOpen("brushPicker", false)
  const browse = (which: "paint" | "vector") => () => {
    close()
    setBrowsing({ kind: which, open: true })
  }
  const closeLibrary = () => setBrowsing((was) => ({ ...was, open: false }))

  const { noun, name, preview } = {
    eraser: {
      noun: "eraser",
      name: eraser.name,
      preview: ERASERS.find((each) => each.pill.id === eraser.id)?.pill,
    },
    vector: {
      noun: "vector brush",
      name: vectorBrush.name,
      preview: vectorBrush,
    },
    paint: { noun: "brush", name: brush.name, preview: brush },
  }[kind]

  return (
    <>
      <Popover.Root
        open={open.brushPicker}
        onOpenChange={(next) => {
          if (next) setQuery(null)
          setOpen("brushPicker", next)
        }}
      >
        <Popover.Trigger asChild>
          <IconButton
            ref={trigger}
            label={`Choose ${noun}: ${name}`}
            // One size for every tool, so nothing beside it moves.
            className="h-7 w-16 rounded-full bg-ink/8 not-aria-disabled:hover:bg-ink/12 not-aria-disabled:active:bg-ink/16 aria-expanded:bg-ink/8"
          >
            <BrushPreview brush={preview ?? eraser} className="h-3 w-12" />
          </IconButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            ref={picker}
            side="top"
            align="start"
            // Every kind's list starts at one place, over the middle of the
            // button for the widest used: half of 288, less half of its 64.
            alignOffset={-112}
            sideOffset={12}
            aria-label={
              kind === "eraser" ? "Choose an eraser" : `Choose a ${noun}`
            }
            // The list itself, not its first button, so that the keys go on
            // meaning what they do on the canvas.
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              ;(event.currentTarget as HTMLElement).focus()
            }}
            onEscapeKeyDown={(event) => {
              // One Escape does one thing.
              if (!searching) return
              event.preventDefault()
              setQuery(null)
            }}
            className={cn(
              "flex max-h-[var(--radix-popover-content-available-height)] flex-col",
              kind === "eraser" ? "w-80 p-2" : "w-72 p-[7px]"
            )}
          >
            {kind === "eraser" ? (
              <EraserTips
                current={eraser.id}
                onPick={(tip) => {
                  send({ type: "setEraser", kind: tip })
                  close()
                }}
              />
            ) : kind === "vector" ? (
              <BrushSets
                key={kind}
                sets={vectorSets}
                home={homeSet(vectorSets, vectorBrush).name}
                current={vectorBrush.id}
                query={query}
                setQuery={setQuery}
                onPick={(next) => {
                  pickVector(next)
                  close()
                }}
                onAll={browse("vector")}
              />
            ) : (
              <BrushSets
                key={kind}
                sets={paintSets}
                home={
                  paintSets.find((set) =>
                    set.brushes.some(({ id }) => id === brush.id)
                  )?.name ?? BUILTIN_SET
                }
                current={brush.id}
                query={query}
                setQuery={setQuery}
                onPick={(next) => {
                  pickPaint(next)
                  close()
                }}
                onAll={browse("paint")}
              />
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <Dialog
        open={browsing.open}
        onOpenChange={(next) => {
          if (!next) closeLibrary()
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          // The paint brushes' library has a Close of its own.
          showCloseButton={browsing.kind === "vector"}
          onCloseAutoFocus={(event) => {
            // The row it was opened from has gone.
            event.preventDefault()
            if (!lastInputWasPointer()) trigger.current?.focus()
          }}
          className={cn(
            "block max-h-[min(36rem,calc(100dvh-4rem))] w-80 overflow-y-auto",
            browsing.kind === "vector" ? "p-4" : "p-0"
          )}
        >
          <DialogTitle className="sr-only">
            {browsing.kind === "vector" ? "All vector brushes" : "All brushes"}
          </DialogTitle>
          {browsing.kind === "vector" ? (
            <VectorBrushLibrary
              library={vectorBrushLibrary}
              store={vectorBrushStore}
              current={vectorBrush}
              select={pickVector}
              apply={(next) => send({ type: "applyVectorBrush", brush: next })}
              canApply={vectorSelection.length > 0}
              makeArt={(art) =>
                art === "scatter"
                  ? engine.scatterBrushFromSelection()
                  : engine.patternBrushFromSelection()
              }
              close={closeLibrary}
            />
          ) : (
            <BrushLibrary
              library={library}
              store={brushStore}
              brush={brush}
              edited={isBrushEdited(savedBrush, brush)}
              onSelect={(next, keepOpen) => {
                if (keepOpen) return hold(next)
                pickPaint(next)
                closeLibrary()
              }}
              onClose={closeLibrary}
              onImport={(files, options) =>
                studioImport(files, {
                  ...options,
                  store: brushStore,
                  shipped: KRITA_TEXTURES,
                  register: (id, texture) =>
                    engine.dispatch({ type: "registerTexture", id, texture }),
                })
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Scrolls a list to the brush in the hand, where it is far down its set. */
function showCurrent(list: HTMLElement | null) {
  const row = list?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (!list || !row) return
  list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2
}

/**
 * One set of brushes at a time, each by the stroke it draws, or whatever a
 * search finds in all of them. The list is one height whatever it holds, so
 * the set's name and the search stay under the hand that uses them.
 */
function BrushSets<Kind extends Brush | VectorBrush>({
  sets,
  home,
  current,
  query,
  setQuery,
  onPick,
  onAll,
}: {
  sets: readonly Readonly<{
    name: string
    brushes: readonly Readonly<{ id: string; name: string; brush: Kind }>[]
  }>[]
  /** The set to open on: the one the brush in the hand is in. */
  home: string
  /** The id of the brush in the hand. */
  current: string
  query: string | null
  setQuery(query: string | null): void
  onPick(brush: Kind): void
  onAll(): void
}) {
  const [chosen, setChosen] = useState(home)
  const set = sets.find(({ name }) => name === chosen) ?? sets[0]
  const wanted = query?.trim() ?? ""
  const searching = wanted !== ""
  const shown = searching
    ? searchShelf(sets, wanted).flatMap(({ brushes }) => brushes)
    : set.brushes
  return (
    <>
      <div className="mb-0.5 flex h-10 shrink-0 items-center justify-between px-1">
        {query === null ? (
          <>
            {/* Not modal: a stroke closes this and the picker, and lands. */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="font-medium text-ink"
                >
                  {set.name}
                  <CaretDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup
                  value={set.name}
                  onValueChange={setChosen}
                >
                  {sets.map(({ name }) => (
                    <DropdownMenuRadioItem key={name} value={name}>
                      {name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <IconButton
              label="Search brushes"
              onClick={() => setQuery("")}
              className="[&_svg]:size-5"
            >
              <MagnifyingGlassIcon />
            </IconButton>
          </>
        ) : (
          <div className="relative w-full">
            <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              autoFocus
              type="search"
              value={query}
              aria-label="Search brushes"
              placeholder="Search brushes"
              className="px-8 [&::-webkit-search-cancel-button]:hidden"
              onChange={(event) => setQuery(event.target.value)}
            />
            <KeyedIconButton
              label="Close search"
              shortcut={<Kbd>Esc</Kbd>}
              size="icon-xs"
              onClick={() => setQuery(null)}
              className="absolute top-1 right-1"
            >
              <XIcon />
            </KeyedIconButton>
          </div>
        )}
      </div>
      <div
        // Another set, or a search, begins at its own place.
        key={searching ? "" : set.name}
        ref={showCurrent}
        role="group"
        aria-label={searching ? "Brushes found" : set.name}
        // Seven rows, with room at the sides for the focus ring.
        className="scroll-rounded relative -mx-[7px] -my-1 flex h-82 min-h-0 flex-col gap-0.5 overflow-y-auto px-[7px] py-1"
      >
        {shown.map(({ id, name, brush }) => (
          <button
            key={id}
            type="button"
            aria-label={name}
            aria-pressed={id === current}
            onClick={() => onPick(brush)}
            className={cn(ROW, "h-11 aria-pressed:font-medium")}
          >
            <BrushPreview cached brush={brush} className="h-6 w-24 shrink-0" />
            <span className="truncate">{name}</span>
          </button>
        ))}
        {searching && shown.length === 0 && (
          <p role="status" className="px-3 py-3.5 text-label">
            No brushes match “{wanted}”
            <span className="mt-1 block text-meta text-ink-2">
              Search looks in every set. Try a shorter name.
            </span>
          </p>
        )}
      </div>
      <div className="mt-0.5 shrink-0 border-t border-hairline pt-0.5">
        <button
          type="button"
          onClick={onAll}
          className="flex h-10 w-full items-center rounded-md px-3 text-label hover:bg-ink/6 active:bg-ink/10"
        >
          All brushes…
        </button>
      </div>
    </>
  )
}

/** The eraser's two tips. It has no library: these are all there are. */
function EraserTips({
  current,
  onPick,
}: {
  current: string
  onPick(kind: EraserKind): void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-0.5">
      {ERASERS.map(({ kind, hint, row }) => (
        <button
          key={kind}
          type="button"
          aria-labelledby={`${id}-${kind}`}
          aria-describedby={`${id}-${kind}-hint`}
          aria-pressed={row.id === current}
          onClick={() => onPick(kind)}
          className={cn(ROW, "group/tip h-[49px]")}
        >
          <BrushPreview brush={row} className="h-5 w-22 shrink-0" />
          <span>
            <span
              id={`${id}-${kind}`}
              className="block group-aria-pressed/tip:font-medium"
            >
              {row.name}
            </span>
            <span
              id={`${id}-${kind}-hint`}
              className="mt-0.5 block text-meta text-ink-2"
            >
              {hint}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
