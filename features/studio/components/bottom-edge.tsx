"use client"

import type { ReactNode, Ref } from "react"

import type { EngineSnapshot } from "@/engine"
import type { PaletteStore } from "@/features/color/lib/palette-store"
import { cn } from "@/lib/utils"

import type { OpenPanels, SetPanelOpen } from "../lib/studio-panels"
import type { StudioEdges } from "../lib/use-studio-edges"
import { BrushDot, type BrushDotProps } from "./brush-dot"
import { CurrentBrush, type CurrentBrushProps } from "./current-brush"
import { ColourSwatches } from "./colour-swatches"
import { EdgePin, StudioEdge, UNCOVERED } from "./studio-edge"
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
  covered,
  off,
  ...brushes
}: Omit<CurrentBrushProps, "open" | "setOpen" | "snapshot"> &
  Omit<BrushDotProps, "open" | "ref" | "setOpen" | "snapshot"> & {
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
      <div
        inert={off}
        className={cn(
          "absolute bottom-9 left-1/2 flex h-8 -translate-x-1/2 items-center motion-safe:transition-opacity",
          // A pin that is not in use is no fainter than the rest.
          off && "opacity-30 [&_[data-pinned=false]]:opacity-100"
        )}
      >
        {/* The row is centred by the pin's icon, not the box around it. */}
        <EdgePin edge="bottom" edges={edges} className="mr-2 -ml-1" />
        <CurrentBrush
          engine={engine}
          snapshot={snapshot}
          onVectorLayer={onVectorLayer}
          open={open}
          setOpen={setOpen}
          onEditBrush={onEditBrush}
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
        data-covered={covered || undefined}
        className={cn(
          "absolute right-6 bottom-9 flex h-8 items-center",
          UNCOVERED
        )}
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
