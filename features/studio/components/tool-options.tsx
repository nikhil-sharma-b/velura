"use client"

import {
  CopySimpleIcon,
  DropHalfIcon,
  MagicWandIcon,
} from "@phosphor-icons/react"

import {
  canJoin,
  drawsOutlineOnly,
  type Engine,
  type EngineSnapshot,
  isVectorTool,
  MAX_TAPER,
  type ShapeStyle,
  type Taper,
} from "@/engine"

import type { RunCommand } from "../lib/studio-commands"
import { QuickSetting } from "./quick-setting"
import { ShapeStylePanel } from "./shape-style-panel"
import { SliderSetting } from "./slider-setting"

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

const percent = (share: number) => Math.round(share * 100)

/** "Start 30%, end 50%", or "None" for a stroke left whole. */
function taperSummary(taper: Taper) {
  if (!taper.start && !taper.end) return "None"
  return `Start ${percent(taper.start)}%, end ${percent(taper.end)}%`
}

/** Start and end under the icon, as "30·50"; a lone 0 for no taper. */
function taperReadout(taper: Taper) {
  if (!taper.start && !taper.end) return "0"
  return `${percent(taper.start)}·${percent(taper.end)}`
}

/** A stroke swelling from a point at one tip to a point at the other. */
function TaperIcon() {
  return (
    <svg viewBox="0 0 256 256" className="size-4" aria-hidden="true">
      <path
        d="M24 168 C 80 120, 176 104, 232 88 C 180 124, 96 152, 24 168 Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * What only the tool in the hand offers, or the selection while there is one.
 * It comes and goes with them, so it sits in a card of its own beside the
 * rails, and there is no card when neither has anything to set.
 */
export function ToolOptions({
  engine,
  snapshot,
  shapeOptions,
  featherRadius,
  runCommand,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<
    EngineSnapshot,
    | "color"
    | "selection"
    | "selectionStyle"
    | "tool"
    | "vectorBrushPressure"
    | "vectorBrushTaper"
    | "vectorNodes"
    | "vectorPaths"
    | "vectorSelection"
    | "wand"
  >
  /** The selected objects' style, or with none selected what the tool gives. */
  shapeOptions: ShapeStyle
  /** How far the feather dialog last softened a selection, in pixels. */
  featherRadius: number
  /** One function for good: the shape options are memoised on it. */
  runCommand: RunCommand
}) {
  if (
    !isVectorTool(snapshot.tool) &&
    snapshot.tool !== "magicWand" &&
    !snapshot.selection
  )
    return null
  return (
    <div
      data-testid="tool-options"
      aria-label="Tool options"
      className="pointer-events-auto flex flex-col items-center gap-1 rounded-xl border border-studio-edge bg-studio-surface/88 p-1.5 shadow-lg backdrop-blur-xl"
    >
      {/* What a new shape is given (19), shown while a shape tool is in the
          hand: filled, outlined, or both, in the current colour. */}
      {isVectorTool(snapshot.tool) && (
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
              snapshot.selectionStyle === null &&
              drawsOutlineOnly(snapshot.tool)
            }
            currentColor={snapshot.color.hex}
            joinable={{
              merge: canJoin(
                snapshot.vectorPaths,
                snapshot.tool === "node" ? snapshot.vectorNodes : [],
                "merge",
                snapshot.vectorSelection
              ),
              segment: canJoin(
                snapshot.vectorPaths,
                snapshot.tool === "node" ? snapshot.vectorNodes : [],
                "segment",
                snapshot.vectorSelection
              ),
            }}
            curves={snapshot.vectorPaths.length > 0}
            runCommand={runCommand}
          />
        </QuickSetting>
      )}
      {/* How far a solid vector stroke narrows to each tip. It comes and goes
          with the brush, so it is here with the shape options, never on the
          rail, whose height stays put. */}
      {snapshot.tool === "pressure" && !snapshot.vectorBrushPressure && (
        <QuickSetting
          label="Taper"
          value={taperSummary(snapshot.vectorBrushTaper)}
          readout={taperReadout(snapshot.vectorBrushTaper)}
          icon={<TaperIcon />}
        >
          <div className="space-y-2">
            {(["start", "end"] as const).map((end) => (
              <SliderSetting
                key={end}
                label={end === "start" ? "Start taper" : "End taper"}
                value={snapshot.vectorBrushTaper[end]}
                min={0}
                max={MAX_TAPER}
                step={0.01}
                scale={100}
                unit="%"
                onChange={(share) =>
                  void engine
                    .dispatch({
                      type: "setVectorBrushTaper",
                      [end]: share,
                    })
                    .catch(() => {})
                }
              />
            ))}
          </div>
        </QuickSetting>
      )}
      {/* The wand's own options (10), shown while it is in the hand: how far a
          colour may stray, and whether it reads the layer or the picture as a
          whole. */}
      {snapshot.tool === "magicWand" && (
        <QuickSetting
          label="Tolerance"
          value={`${snapshot.wand.tolerance}, ${snapshot.wand.sample === "layer" ? "active layer" : "all layers"}`}
          readout={`${snapshot.wand.tolerance}`}
          icon={<MagicWandIcon />}
        >
          <SliderSetting
            label="Tolerance"
            value={snapshot.wand.tolerance}
            min={0}
            max={255}
            step={1}
            onChange={(tolerance) =>
              void engine.dispatch({
                type: "setWandOptions",
                tolerance,
              })
            }
          />
          <div
            role="group"
            aria-label="Sample"
            className="mt-3 grid grid-cols-2 gap-1 text-xs"
          >
            {(["layer", "composite"] as const).map((sample) => (
              <button
                key={sample}
                type="button"
                aria-pressed={snapshot.wand.sample === sample}
                className="rounded-md border border-transparent px-2 py-1 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-accent dark:aria-pressed:bg-primary/10"
                onClick={() =>
                  void engine.dispatch({
                    type: "setWandOptions",
                    sample,
                  })
                }
              >
                {sample === "layer" ? "Active layer" : "All layers"}
              </button>
            ))}
          </div>
        </QuickSetting>
      )}
      {/* What can be done with a selection once there is one (11): its edges
          softened, and what it covers lifted to a layer. */}
      {snapshot.selection && (
        <QuickSetting
          label="Feather"
          value={`${featherRadius} px`}
          readout={`${featherRadius}`}
          icon={<DropHalfIcon />}
        >
          <div className="grid grid-cols-2 gap-1 text-xs">
            <button
              type="button"
              className="rounded-md border border-studio-edge px-2 py-1 hover:bg-muted"
              onClick={() => runCommand("select.feather")}
            >
              Feather…
            </button>
            <button
              type="button"
              className="flex items-center justify-center gap-1 rounded-md border border-studio-edge px-2 py-1 hover:bg-muted"
              onClick={() => runCommand("select.copyToLayer")}
            >
              <CopySimpleIcon /> To layer
            </button>
          </div>
        </QuickSetting>
      )}
    </div>
  )
}
