"use client"

import type { ComponentProps, ReactNode } from "react"

import type { EngineSnapshot } from "@/engine"
import type { PaletteStore } from "@/features/color/lib/palette-store"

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
  ...brushes
}: Omit<CurrentBrushProps, "open" | "setOpen" | "snapshot"> &
  Omit<BrushDotProps, "open" | "ref" | "setOpen" | "snapshot"> &
  Pick<ComponentProps<typeof QuickSettings>, "penStore"> & {
    snapshot: EngineSnapshot
    palettes: PaletteStore
    open: OpenPanels
    setOpen: SetPanelOpen
    /** Opens in place above the swatches, and hides with the edge. */
    colourPanel: ReactNode
    onToggleColour(): void
    edges: StudioEdges
    /** The brush dot, which takes focus back when the brush editor closes. */
    brushDotRef: BrushDotProps["ref"]
  }) {
  return (
    <StudioEdge edge="bottom" edges={edges}>
      {open.color && (
        <aside
          data-takes-pointer
          // One height whatever it lists, so the wheel stays under the pen as
          // the recent colours above its foot come and go.
          className="scroll-rounded absolute bottom-21 left-1/2 h-[min(36rem,calc(100dvh-7.5rem))] w-72 max-w-[calc(100vw-3rem)] -translate-x-1/2 overflow-y-auto rounded-xl raised"
        >
          {colourPanel}
        </aside>
      )}
      {/* Clear of the corner, where Next puts its badge in development. */}
      <div className="absolute bottom-9 left-18 flex h-8 items-center">
        <QuickSettings
          engine={engine}
          snapshot={snapshot}
          open={open}
          setOpen={setOpen}
          penStore={penStore}
        />
      </div>
      <div className="absolute bottom-9 left-1/2 flex h-8 -translate-x-1/2 items-center">
        <EdgePin edge="bottom" edges={edges} className="mr-2" />
        <CurrentBrush
          engine={engine}
          snapshot={snapshot}
          onVectorLayer={onVectorLayer}
          open={open}
          setOpen={setOpen}
          {...brushes}
        />
        <div className="mr-6 ml-4">
          <ColourSwatches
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
      <div className="absolute right-6 bottom-9 flex h-8 items-center">
        <ViewControls
          engine={engine}
          view={snapshot.view}
          runCommand={runCommand}
        />
      </div>
    </StudioEdge>
  )
}
