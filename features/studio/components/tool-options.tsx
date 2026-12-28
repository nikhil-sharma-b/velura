"use client"

import {
  canJoin,
  drawsOutlineOnly,
  type Engine,
  type EngineSnapshot,
  type ShapeStyle,
} from "@/engine"

import type { RunCommand } from "../lib/studio-commands"
import { QuickSetting } from "./quick-setting"
import { ShapeStylePanel } from "./shape-style-panel"

/**
 * What a new shape is given, drawn: a square filled, outlined, or both, so
 * the trigger says which at a glance where a width alone could not.
 */
function ShapePaintIcon({ style }: { style: ShapeStyle }) {
  // With neither paint on, a faint dashed square, so the trigger is never
  // blank.
  const bare = !style.fill && !style.stroke
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4">
      <rect
        x="2"
        y="2"
        width="12"
        height="12"
        rx="1.5"
        fill={style.fill ? "currentColor" : "none"}
        fillOpacity={style.stroke ? 0.35 : 0.85}
        stroke={style.stroke || bare ? "currentColor" : "none"}
        strokeOpacity={bare ? 0.5 : 1}
        strokeWidth="1.5"
        strokeDasharray={bare ? "2 2" : undefined}
      />
    </svg>
  )
}

/** What a shape is given, in words, for the shape options' trigger. */
function shapeSummary(style: ShapeStyle): string {
  return (
    [style.fill && "filled", style.stroke && `${style.strokeWidth}px outline`]
      .filter(Boolean)
      .join(", ") || "no paint"
  )
}

const shapeReadout = (style: ShapeStyle) =>
  style.stroke ? `${style.strokeWidth}` : "fill"

/** What a new shape is given (19): filled, outlined or both, in the colour. */
export function ToolOptions({
  engine,
  snapshot,
  shapeOptions,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    | "color"
    | "selectionStyle"
    | "tool"
    | "vectorNodes"
    | "vectorPaths"
    | "vectorSelection"
  >
  /** The selected objects' style, or with none selected what the tool gives. */
  shapeOptions: ShapeStyle
  /** One function for good: the shape options are memoised on it. */
  runCommand: RunCommand
}) {
  const nodes = snapshot.tool === "node" ? snapshot.vectorNodes : []
  const joins = (mode: "merge" | "segment") =>
    canJoin(snapshot.vectorPaths, nodes, mode, snapshot.vectorSelection)
  return (
    <QuickSetting
      label="Shape"
      value={shapeSummary(shapeOptions)}
      readout={shapeReadout(shapeOptions)}
      icon={<ShapePaintIcon style={shapeOptions} />}
    >
      <ShapeStylePanel
        engine={engine}
        style={shapeOptions}
        selected={snapshot.selectionStyle !== null}
        outlineOnly={
          snapshot.selectionStyle === null && drawsOutlineOnly(snapshot.tool)
        }
        currentColor={snapshot.color.hex}
        joinable={{ merge: joins("merge"), segment: joins("segment") }}
        curves={snapshot.vectorPaths.length > 0}
        runCommand={runCommand}
      />
    </QuickSetting>
  )
}
