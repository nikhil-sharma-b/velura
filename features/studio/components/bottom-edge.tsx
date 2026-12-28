"use client"

import type { ComponentProps, ReactNode, Ref } from "react"

import type { EngineSnapshot } from "@/engine"
import type { PaletteStore } from "@/features/color/lib/palette-store"
import { cn } from "@/lib/utils"

import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import type { StudioEdges } from "../lib/use-studio-edges"
import { BrushDot, type BrushDotProps } from "./brush-dot"
import { CurrentBrush, type CurrentBrushProps } from "./current-brush"
import { ColourSwatches } from "./colour-swatches"
import { QuickSettings } from "./quick-settings"
import { EdgePin, StudioEdge } from "./studio-edge"
import { ViewControls } from "./view-controls"

/**
 * The bottom edge: what the tool in the hand marks with, in the middle, and
 * how large the painting is seen on the right. Everything in the middle is one
 * size for every tool, so nothing moves as they change.
 */
export function BottomEdge({
  snapshot,
  palettes,
  open,
  colourPanel,
  onToggleColour,
  colourRef,
  edges,
  runCommand,
  engine,
  intoMask,
  onVectorLayer,
  setOpen,
  onSizing,
  onEditBrush,
  brushDotRef,
  penStore,
  covered,
  off,
  ...brushes
}: Omit<CurrentBrushProps, "open" | "setOpen" | "snapshot"> &
  Omit<BrushDotProps, "open" | "ref" | "setOpen" | "snapshot"> &
  Pick<ComponentProps<typeof QuickSettings>, "penStore"> & {
    snapshot: EngineSnapshot
    palettes: PaletteStore
    open: OpenPanels
    setOpen: SetPanelOpen
    /** Opens in place above the swatches, and places itself there. */
    colourPanel: ReactNode
    onToggleColour(): void
    /** The current colour, which takes focus back when its picker closes. */
    colourRef: Ref<HTMLButtonElement>
    edges: StudioEdges
    /** The layer sheet lies over the zoom. */
    covered: boolean
    /** All but the zoom is there to be seen, and does nothing. */
    off: boolean
    /** The brush dot, which takes focus back when the brush editor closes. */
    brushDotRef: BrushDotProps["ref"]
  }) {
  return (
    <StudioEdge edge="bottom" edges={edges}>
      {/* Clear of the corner, where Next puts its badge in development. */}
      <div
        inert={off}
        className={cn(
          "absolute bottom-9 left-18 flex h-8 items-center motion-safe:transition-opacity",
          off && "opacity-30"
        )}
      >
        <QuickSettings
          engine={engine}
          snapshot={snapshot}
          open={open}
          setOpen={setOpen}
          penStore={penStore}
        />
      </div>
      <div
        inert={off}
        className={cn(
          "absolute bottom-9 left-1/2 flex h-8 -translate-x-1/2 items-center motion-safe:transition-opacity",
          // A pin that is not in use is no fainter than the rest.
          off && "opacity-30 [&_[data-pinned=false]]:opacity-100"
        )}
      >
        <EdgePin edge="bottom" edges={edges} className="mr-2" />
        <CurrentBrush
          engine={engine}
          snapshot={snapshot}
          onVectorLayer={onVectorLayer}
          open={open}
          setOpen={setOpen}
          {...brushes}
        />
        <div className="relative mr-6 ml-4">
          {open.color && colourPanel}
          <ColourSwatches
            ref={colourRef}
            engine={engine}
            hex={snapshot.color.hex}
            store={palettes}
            open={open.color}
            onToggle={onToggleColour}
          />
        </div>
        <BrushDot
          ref={brushDotRef}
          engine={engine}
          snapshot={snapshot}
          intoMask={intoMask}
          onVectorLayer={onVectorLayer}
          open={open}
          setOpen={setOpen}
          onSizing={onSizing}
          onEditBrush={onEditBrush}
          runCommand={runCommand}
        />
      </div>
      <div
        inert={covered}
        className="absolute right-6 bottom-9 flex h-8 items-center inert:invisible"
      >
        <ViewControls
          engine={engine}
          view={snapshot.view}
          runCommand={runCommand}
        />
      </div>
    </StudioEdge>
  )
}
