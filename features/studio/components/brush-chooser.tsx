"use client"

import { Popover } from "@/components/ui/popover"
import type { Engine, EngineSnapshot } from "@/engine"
import type { Brush } from "@/engine/brush/brush"
import { cn } from "@/lib/utils"

import { brushCommand, isBrushEdited } from "../lib/brush-draft"
import type { BrushLibraryState, BrushStore } from "../lib/brush-store"
import { KRITA_TEXTURES } from "../lib/shipped-textures"
import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import { studioImport } from "../lib/texture-import"
import type {
  VectorBrushLibrary as VectorBrushLibraryState,
  VectorBrushStore,
} from "../lib/vector-brush-store"
import { EraserToolIcon, VectorBrushToolIcon } from "./brush-icon"
import { BrushLibrary } from "./brush-library"
import { BrushPreview } from "./brush-preview"
import { IconButton } from "./icon-button"
import { VectorBrushLibrary } from "./vector-brush-library"

/**
 * What the pixel and vector brush panels share, so one is as tall as the
 * other: the height they may grow to before they scroll, and their look.
 */
const BRUSH_PANEL =
  "scroll-rounded max-h-[min(36rem,var(--radix-popover-content-available-height))] overflow-y-auto"

/** One size for every tool, so nothing beside it moves as the tool changes. */
const CURRENT = "h-7 w-16 rounded-full"

type ChooserPanel = "brushLibrary" | "erasers" | "vectorBrushes"

export type BrushChooserProps = {
  engine: Pick<
    Engine,
    "dispatch" | "patternBrushFromSelection" | "scatterBrushFromSelection"
  >
  snapshot: Pick<
    EngineSnapshot,
    | "brush"
    | "eraser"
    | "tool"
    | "vectorBrush"
    | "vectorBrushPressure"
    | "vectorSelection"
  >
  open: Pick<OpenPanels, ChooserPanel>
  setOpen: SetPanelOpen<ChooserPanel>
  library: BrushLibraryState
  brushStore: BrushStore
  /** The brush as it was last saved, which the one in the hand may be ahead of. */
  savedBrush: Brush
  onSavedBrush(brush: Brush): void
  vectorBrushLibrary: VectorBrushLibraryState
  vectorBrushStore: VectorBrushStore
}

/**
 * What the tool in the hand marks with, and the way to another: the brush, the
 * vector brush or the eraser is chosen from one button in one place, whichever
 * tool is held, so a key that changes the tool leaves the focus where it was.
 */
export function BrushChooser({
  engine,
  snapshot,
  open,
  setOpen,
  library,
  brushStore,
  savedBrush,
  onSavedBrush,
  vectorBrushLibrary,
  vectorBrushStore,
}: BrushChooserProps) {
  if (
    snapshot.tool === "pressure" ||
    ((snapshot.tool === "node" || snapshot.tool === "objectSelect") &&
      snapshot.vectorSelection.length > 0)
  )
    return (
      <Popover.Root
        modal
        open={open.vectorBrushes}
        onOpenChange={(next) => setOpen("vectorBrushes", next)}
      >
        <Popover.Trigger asChild>
          <IconButton
            label={`Choose vector brush: ${snapshot.vectorBrush.name}`}
            className={CURRENT}
          >
            <VectorBrushToolIcon
              kind={snapshot.vectorBrushPressure ? "pressure" : "solid"}
            />
          </IconButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="center"
            aria-label="Choose a vector brush"
            className={cn(BRUSH_PANEL, "w-72")}
          >
            <VectorBrushLibrary
              library={vectorBrushLibrary}
              store={vectorBrushStore}
              current={snapshot.vectorBrush}
              select={(brush) => {
                void engine.dispatch({
                  type: "setVectorBrush",
                  brush,
                })
              }}
              apply={(brush) => {
                void engine.dispatch({
                  type: "applyVectorBrush",
                  brush,
                })
              }}
              canApply={snapshot.vectorSelection.length > 0}
              makeArt={(kind) =>
                kind === "scatter"
                  ? engine.scatterBrushFromSelection()
                  : engine.patternBrushFromSelection()
              }
              close={() => setOpen("vectorBrushes", false)}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    )
  if (snapshot.tool === "eraser")
    return (
      <Popover.Root
        modal
        open={open.erasers}
        onOpenChange={(next) => setOpen("erasers", next)}
      >
        <Popover.Trigger asChild>
          <IconButton
            label={`Choose eraser: ${snapshot.eraser.name}`}
            className={CURRENT}
          >
            <EraserToolIcon
              kind={
                snapshot.eraser.id === "eraser:pressure" ? "pressure" : "solid"
              }
            />
          </IconButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="center"
            aria-label="Choose an eraser"
            className="scroll-rounded max-h-[var(--radix-popover-content-available-height)] w-72 overflow-y-auto"
          >
            <h2 className="mb-2 text-label font-medium">Erasers</h2>
            {(["solid", "pressure"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={snapshot.eraser.id === `eraser:${kind}`}
                className="mb-1 flex w-full items-center gap-3 rounded-md border border-transparent p-3 text-left hover:bg-ink/6 active:bg-ink/10 aria-pressed:border-ink aria-pressed:bg-ink/6"
                onClick={() => {
                  void engine.dispatch({
                    type: "setEraser",
                    kind,
                  })
                  setOpen("erasers", false)
                }}
              >
                <EraserToolIcon kind={kind} className="size-5" />
                <span>
                  <span className="block text-label font-medium">
                    {kind === "solid" ? "Solid eraser" : "Pressure eraser"}
                  </span>
                  <span className="block text-meta text-ink-2">
                    {kind === "solid"
                      ? "Hard edge · constant size at any pressure"
                      : "Hard edge · press harder for a wider erase"}
                  </span>
                </span>
              </button>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    )
  return (
    <Popover.Root
      modal
      open={open.brushLibrary}
      onOpenChange={(next) => setOpen("brushLibrary", next)}
    >
      <Popover.Trigger asChild>
        <IconButton
          label={`Choose brush: ${snapshot.brush.name}`}
          className={CURRENT}
        >
          <BrushPreview brush={snapshot.brush} className="h-5 w-14" />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          aria-label="Choose a brush"
          className={cn(BRUSH_PANEL, "w-80 max-w-[calc(100vw-24px)] p-0")}
        >
          <BrushLibrary
            library={library}
            store={brushStore}
            brush={snapshot.brush}
            edited={isBrushEdited(savedBrush, snapshot.brush)}
            onSelect={(next, keepOpen) => {
              void engine.dispatch(brushCommand(next))
              onSavedBrush(next)
              if (!keepOpen) setOpen("brushLibrary", false)
            }}
            onClose={() => setOpen("brushLibrary", false)}
            onImport={(files, options) =>
              studioImport(files, {
                ...options,
                store: brushStore,
                shipped: KRITA_TEXTURES,
                register: (id, texture) =>
                  engine.dispatch({
                    type: "registerTexture",
                    id,
                    texture,
                  }),
              })
            }
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
