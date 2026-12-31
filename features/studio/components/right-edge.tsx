"use client"

import { PlusIcon, StackIcon } from "@phosphor-icons/react"
import { type ComponentProps, useEffect, useRef, useState } from "react"

import { PANEL } from "@/components/ui/styles"
import type { Engine, LayerSummary } from "@/engine"
import { leaves } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { leavesTopFirst } from "../lib/layer-tree"
import { useSelectedGroup } from "../lib/use-selected-group"
import type { StudioEdges } from "../lib/use-studio-edges"
import { IconButton } from "./icon-button"
import { LayerSheet } from "./layer-sheet"
import { EdgePin, StudioEdge, UNCOVERED } from "./studio-edge"
import { ThumbnailCanvas } from "./thumbnail-canvas"

/** A layer as a round picture of what is on it; the active one is ringed. */
function RoundThumbnail({
  engine,
  layer,
  hidden,
  active,
  onPick,
}: {
  engine: Pick<Engine, "attachThumbnail" | "dispatch">
  layer: LayerSummary
  hidden: boolean
  active: boolean
  onPick(): void
}) {
  return (
    <IconButton
      label={hidden ? `${layer.name} — hidden` : layer.name}
      side="left"
      aria-pressed={active}
      data-testid={`edge-layer-${layer.name}`}
      onClick={() => {
        onPick()
        void engine.dispatch({ type: "selectLayer", id: layer.id })
      }}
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
 * place the layer sheet that "Show layers" opens.
 */
export function RightEdge({
  engine,
  snapshot,
  layersOpen,
  onLayersOpen,
  covered,
  off,
  edges,
  onPlaceImage,
  canRun,
  runCommand,
}: Pick<
  ComponentProps<typeof LayerSheet>,
  "canRun" | "engine" | "onPlaceImage" | "runCommand" | "snapshot"
> & {
  layersOpen: boolean
  onLayersOpen(open: boolean): void
  /** The brush editor lies over it. */
  covered: boolean
  /** The layers are there to be seen, and do nothing. */
  off: boolean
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
  /** Kept here too, so that closing the sheet does not put a group down. */
  const { group, selectGroup } = useSelectedGroup(snapshot)
  /** Kept here, so that the sheet opens again with its groups as they were. */
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(
    new Set()
  )
  const toggleGroup = (id: string) =>
    setClosedGroups((was) => {
      const closed = new Set(was)
      if (!closed.delete(id)) closed.add(id)
      return closed
    })

  return (
    <StudioEdge edge="right" edges={edges} covered={covered} off={off}>
      {layersOpen ? (
        <aside
          ref={leaves}
          data-takes-pointer
          data-covered={covered || undefined}
          className={cn(
            "absolute inset-y-7 right-7 flex w-80 max-w-[calc(100vw-3.5rem)] flex-col rounded-xl raised slide-in-from-right-2 slide-out-to-right-1 data-covered:animate-covered",
            PANEL
          )}
        >
          <LayerSheet
            engine={engine}
            snapshot={snapshot}
            selectedGroup={group}
            onSelectGroup={selectGroup}
            closedGroups={closedGroups}
            onToggleGroup={toggleGroup}
            collapseRef={toggle}
            pin={
              <EdgePin
                edge="right"
                edges={edges}
                className="size-7 rounded-sm"
              />
            }
            onPlaceImage={onPlaceImage}
            canRun={canRun}
            runCommand={runCommand}
            onCollapse={() => openLayers(false)}
          />
        </aside>
      ) : (
        <div
          data-covered={covered || undefined}
          className={cn(
            "absolute top-[max(calc(4.75rem+var(--rulers)),min(calc(50%-194px),256px))] right-5 bottom-23 flex w-12 flex-col items-center",
            UNCOVERED
          )}
        >
          <EdgePin edge="right" edges={edges} />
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
                  onPick={() => selectGroup(null)}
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
