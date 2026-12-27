"use client"

import { PlusIcon, StackIcon } from "@phosphor-icons/react"
import { type ComponentProps, useEffect, useRef } from "react"

import type { Engine, LayerSummary } from "@/engine"
import { cn } from "@/lib/utils"

import { leavesTopFirst } from "../lib/layer-tree"
import type { StudioEdges } from "../lib/use-studio-edges"
import { IconButton } from "./icon-button"
import { LayerPanel } from "./layer-panel"
import { EdgePin, StudioEdge } from "./studio-edge"
import { ThumbnailCanvas } from "./thumbnail-canvas"

/** A layer as a round picture of what is on it; the active one is ringed. */
function RoundThumbnail({
  engine,
  layer,
  hidden,
  active,
}: {
  engine: Pick<Engine, "attachThumbnail" | "dispatch">
  layer: LayerSummary
  hidden: boolean
  active: boolean
}) {
  return (
    <IconButton
      label={hidden ? `${layer.name} — hidden` : layer.name}
      side="left"
      aria-pressed={active}
      data-testid={`edge-layer-${layer.name}`}
      onClick={() =>
        void engine.dispatch({ type: "selectLayer", id: layer.id })
      }
      className={cn(
        "rounded-full bg-paper-raised",
        active ? "size-10 border-[1.5px] border-vermilion" : "border-ink/15"
      )}
    >
      <ThumbnailCanvas
        engine={engine}
        id={layer.id}
        edge={active ? 37 : 30}
        className={cn("rounded-full", hidden && "opacity-30 grayscale")}
      />
    </IconButton>
  )
}

/**
 * The right edge: the layers as round thumbnails, topmost first, or in their
 * place the layer panel that "Show layers" opens.
 */
export function RightEdge({
  engine,
  snapshot,
  layersOpen,
  onLayersOpen,
  covered,
  edges,
  runCommand,
}: Pick<
  ComponentProps<typeof LayerPanel>,
  "engine" | "runCommand" | "snapshot"
> & {
  layersOpen: boolean
  onLayersOpen(open: boolean): void
  /** The brush editor lies over it. */
  covered: boolean
  edges: StudioEdges
}) {
  /** Whichever of show and collapse is there; focus follows the swap. */
  const toggle = useRef<HTMLButtonElement>(null)
  const toggled = useRef(false)
  /**
   * Show and collapse are two buttons that replace each other, so the one
   * pressed unmounts under the keyboard. Focus moves to its replacement — only
   * after a press, never on the first render.
   */
  useEffect(() => {
    if (!toggled.current) return
    toggled.current = false
    toggle.current?.focus()
  }, [layersOpen])
  const openLayers = (open: boolean) => {
    toggled.current = true
    onLayersOpen(open)
  }
  const pin = <EdgePin edge="right" edges={edges} />

  return (
    <StudioEdge edge="right" edges={edges} covered={covered}>
      {layersOpen ? (
        <aside
          data-takes-pointer
          className="scroll-rounded absolute top-19 right-7 flex max-h-[calc(100%-10.5rem)] w-72 max-w-[calc(100vw-6rem)] flex-col overflow-y-auto rounded-xl raised"
        >
          <LayerPanel
            engine={engine}
            snapshot={snapshot}
            collapseRef={toggle}
            pin={pin}
            runCommand={runCommand}
            onCollapse={() => openLayers(false)}
          />
        </aside>
      ) : (
        <div className="absolute top-[clamp(4.75rem,calc(50%-194px),256px)] right-5 bottom-23 flex w-12 flex-col items-center">
          {pin}
          <IconButton
            ref={toggle}
            label="Show layers"
            side="left"
            aria-expanded={false}
            onClick={() => openLayers(true)}
            className="mt-2 mb-2.5"
          >
            <StackIcon />
          </IconButton>
          {/* More layers than the window is tall for scroll, under the icons
              alone: between them the canvas still takes the stroke. */}
          <ul className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:none]">
            {leavesTopFirst(snapshot.layers).map(({ layer, hidden }) => (
              <li key={layer.id} className="grid size-12 place-items-center">
                <RoundThumbnail
                  engine={engine}
                  layer={layer}
                  hidden={hidden}
                  active={layer.id === snapshot.activeLayerId}
                />
              </li>
            ))}
          </ul>
          <IconButton
            label="Add layer"
            command="layer.add"
            side="left"
            onClick={() => runCommand("layer.add")}
            className="mt-2"
          >
            <PlusIcon />
          </IconButton>
        </div>
      )}
    </StudioEdge>
  )
}
