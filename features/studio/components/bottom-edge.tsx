"use client"

import type { ComponentProps, ReactNode } from "react"

import type { EngineSnapshot, ShapeStyle } from "@/engine"
import type { PaletteStore } from "@/features/color/lib/palette-store"

import type { OpenPanels } from "../lib/studio-panels"
import type { StudioEdges } from "../lib/use-studio-edges"
import { BrushChooser, type BrushChooserProps } from "./brush-chooser"
import { BrushDot } from "./brush-dot"
import { ColourSwatches } from "./colour-swatches"
import { QuickSettings } from "./quick-settings"
import { EdgePin, StudioEdge } from "./studio-edge"
import { ViewControls } from "./view-controls"

/**
 * The bottom edge: what the tool in the hand marks with, in the middle; its
 * other settings on the left; and how large the painting is seen on the right.
 */
export function BottomEdge({
  snapshot,
  shapeOptions,
  palettes,
  open,
  colourPanel,
  onToggleColour,
  edges,
  runCommand,
  engine,
  intoMask,
  setOpen,
  onToggleBrushEditor,
  brushEditorButtonRef,
  penStore,
  ...chooser
}: Omit<BrushChooserProps, "snapshot"> &
  Omit<ComponentProps<typeof QuickSettings>, "open" | "snapshot"> & {
    snapshot: EngineSnapshot
    /** The selected objects' style, or with none selected what the tool gives. */
    shapeOptions: ShapeStyle
    palettes: PaletteStore
    open: OpenPanels
    /** Opens in place above the swatches, and hides with the edge. */
    colourPanel: ReactNode
    onToggleColour(): void
    edges: StudioEdges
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
      {/* On a window too narrow for all three, these stand above the row. They
          start clear of the corner, where Next puts its badge in development. */}
      <div className="absolute bottom-9 left-18 flex h-8 items-center max-[940px]:bottom-21">
        <QuickSettings
          engine={engine}
          snapshot={snapshot}
          intoMask={intoMask}
          open={open}
          setOpen={setOpen}
          onToggleBrushEditor={onToggleBrushEditor}
          brushEditorButtonRef={brushEditorButtonRef}
          penStore={penStore}
          runCommand={runCommand}
        />
      </div>
      <div className="absolute bottom-9 left-1/2 flex h-8 -translate-x-1/2 items-center">
        <EdgePin edge="bottom" edges={edges} className="mr-2" />
        <BrushChooser
          engine={engine}
          snapshot={snapshot}
          open={open}
          setOpen={setOpen}
          {...chooser}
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
          engine={engine}
          snapshot={snapshot}
          shapeOptions={shapeOptions}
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
