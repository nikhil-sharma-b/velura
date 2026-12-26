"use client"

import {
  ArrowsOutCardinalIcon,
  EraserIcon,
  EyedropperIcon,
  LassoIcon,
  PaintBrushIcon,
} from "@phosphor-icons/react"
import { type ComponentProps, useState } from "react"

import {
  type Engine,
  type EngineSnapshot,
  isSelectionTool,
  type LayerSummary,
  type SelectionTool,
  type Tool,
} from "@/engine"
import { cn } from "@/lib/utils"

import { type RunCommand, transformCommand } from "../lib/studio-commands"
import type { StudioEdges } from "../lib/use-studio-edges"
import { ShapeEraserIcon, SmudgeToolIcon } from "./brush-icon"
import { IconButton } from "./icon-button"
import { EdgePin, StudioEdge } from "./studio-edge"

/** A tool on the edge; the one in the hand has a soft ink disc behind it. */
function EdgeTool({
  active,
  dimmed = false,
  className,
  ...props
}: ComponentProps<typeof IconButton> & { active: boolean; dimmed?: boolean }) {
  return (
    <IconButton
      {...props}
      side="right"
      size="icon-lg"
      aria-pressed={active}
      className={cn(
        "rounded-full aria-pressed:bg-ink/8!",
        dimmed && DIMMED_TOOL,
        className
      )}
    />
  )
}

/**
 * A tool, or a group of them, that cannot act on the layer in hand, brought up
 * when pointed at. It can still be picked, so its icon keeps the 3:1 an icon
 * needs.
 */
export const DIMMED_TOOL =
  "opacity-55 motion-safe:transition-opacity focus-within:opacity-100 hover:opacity-100"

/**
 * The left edge: the tools, one of them in the hand. A tool that cannot act on
 * the layer in hand is dimmed.
 */
export function LeftEdge({
  engine,
  snapshot,
  layer,
  intoMask,
  edges,
  picking,
  onPicking,
  canTransform,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    | "imageTransform"
    | "layerTransform"
    | "tool"
    | "vectorEraser"
    | "vectorTransform"
  >
  /** The layer in hand, which decides what each tool can do. */
  layer: LayerSummary | undefined
  /** Paint goes into that layer's mask rather than the layer. */
  intoMask: boolean
  edges: StudioEdges
  /** The next press on the canvas picks up its colour. */
  picking: boolean
  onPicking(picking: boolean): void
  /** Whether what is on the layer in hand can be moved, scaled and turned. */
  canTransform: boolean
  runCommand: RunCommand
}) {
  // The layer in hand decides which tools can act on it, as the engine does: a
  // locked layer or a group takes no tool but a selection; paint never goes on
  // a vector layer, and a placed photo takes neither brush nor eraser until it
  // is painted on, save into either's mask.
  const untouchable = !layer || layer.kind === "group" || !!layer.locked
  const isVector = layer?.kind === "vector"
  const onPlacedPhoto = layer?.kind === "raster" && layer.image && !intoMask
  const paintDimmed = untouchable || (isVector && !intoMask) || !!onPlacedPhoto
  const eraserDimmed = untouchable || !!onPlacedPhoto
  // On a vector layer the eraser is two: one takes the pixels under its tip,
  // the other whole shapes. A press while it is held swaps them.
  const vectorErasing = isVector && !intoMask
  const shapeEraser = vectorErasing && snapshot.vectorEraser === "object"
  const transforming =
    !!snapshot.imageTransform ||
    !!snapshot.layerTransform ||
    !!snapshot.vectorTransform

  // The selection tool last in the hand, which is the one this picks up; the
  // others are in the bar it brings up.
  const [selecting, setSelecting] = useState<SelectionTool>("lasso")
  // Moving the outline is on its key alone, so this never takes it up.
  if (
    isSelectionTool(snapshot.tool) &&
    snapshot.tool !== "moveSelection" &&
    snapshot.tool !== selecting
  )
    setSelecting(snapshot.tool)

  const pick = (tool: Tool) => {
    onPicking(false)
    runCommand(`tool.${tool}`)
  }
  // While a box is up, moving is what the hand is doing.
  const held = picking || transforming ? null : snapshot.tool

  return (
    <StudioEdge edge="left" edges={edges}>
      <div className="absolute top-[max(1rem,calc(50%-156px))] left-[22px] flex w-9 flex-col items-center gap-3">
        <EdgePin edge="left" edges={edges} className="-mb-1.5" />
        <EdgeTool
          label="Brush tool"
          detail="Works on paint layers"
          command="tool.brush"
          active={held === "brush"}
          dimmed={paintDimmed}
          onClick={() => pick("brush")}
        >
          <PaintBrushIcon />
        </EdgeTool>
        <EdgeTool
          label={
            !vectorErasing
              ? "Eraser tool"
              : shapeEraser
                ? "Shape eraser tool"
                : "Pixel eraser tool"
          }
          detail={
            vectorErasing
              ? `Press again for the ${shapeEraser ? "pixel" : "shape"} eraser`
              : "Works on paint and vector layers"
          }
          command="tool.eraser"
          active={held === "eraser"}
          dimmed={eraserDimmed}
          onClick={() => {
            if (vectorErasing && held === "eraser")
              void engine.dispatch({
                type: "setVectorEraser",
                mode: shapeEraser ? "pixel" : "object",
              })
            pick("eraser")
          }}
        >
          {shapeEraser ? <ShapeEraserIcon /> : <EraserIcon />}
        </EdgeTool>
        <EdgeTool
          label="Smudge tool"
          detail="Works on paint layers"
          command="tool.smudge"
          active={held === "smudge"}
          dimmed={paintDimmed}
          onClick={() => pick("smudge")}
        >
          <SmudgeToolIcon />
        </EdgeTool>
        <EdgeTool
          label="Select"
          detail="Works on any layer"
          command={`tool.${selecting}`}
          active={!!held && isSelectionTool(held)}
          onClick={() => pick(selecting)}
        >
          <LassoIcon />
        </EdgeTool>
        <EdgeTool
          label="Move, scale or rotate"
          command={transformCommand(layer)}
          active={transforming}
          disabled={!canTransform}
          reason={isVector ? "Select an object first" : "Not on this layer"}
          onClick={() => {
            onPicking(false)
            runCommand(transformCommand(layer))
          }}
        >
          <ArrowsOutCardinalIcon />
        </EdgeTool>
        <EdgeTool
          label="Eyedropper"
          detail="Picks the colour you press next"
          command="tool.eyedropper"
          active={picking}
          onClick={() => onPicking(!picking)}
        >
          <EyedropperIcon />
        </EdgeTool>
      </div>
    </StudioEdge>
  )
}
