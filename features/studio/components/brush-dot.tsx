"use client"

import { Popover } from "@/components/ui/popover"
import {
  type Engine,
  type EngineSnapshot,
  isVectorTool,
  type ShapeStyle,
} from "@/engine"

import { MAX_RADIUS, MIN_RADIUS } from "../lib/studio-commands"
import { IconButton } from "./icon-button"
import { SliderSetting } from "./slider-setting"

/** How wide the disc in the dot is drawn, in CSS px, at the ends of its range. */
const DISC = { least: 3, most: 20 }

/**
 * The size of what is in the hand, as a dot that grows and fades with it: a
 * tip's size, or the width a vector tool outlines with — the same width the
 * shape options set, so the two are one control, not two. A press opens it.
 */
export function BrushDot({
  engine,
  snapshot,
  shapeOptions,
}: {
  engine: Pick<Engine, "dispatch">
  snapshot: Pick<EngineSnapshot, "brush" | "eraser" | "smudge" | "tool">
  /** The selected objects' style, or with none selected what the tool gives. */
  shapeOptions: ShapeStyle
}) {
  const tip = snapshot.tool === "eraser" ? snapshot.eraser : snapshot.brush
  // Smudge keeps a size of its own, apart from the brush whose tip it wears.
  const smudging = snapshot.tool === "smudge"
  // With a vector tool in the hand, the size setting is the outline width.
  const outlining = isVectorTool(snapshot.tool)
  const tipRadius = smudging ? snapshot.smudge.radius : tip.shape.radius
  const radius = outlining ? shapeOptions.strokeWidth / 2 : tipRadius
  // By the square root, so the small sizes a hand uses most are told apart.
  const disc =
    DISC.least + (DISC.most - DISC.least) * Math.sqrt(radius / MAX_RADIUS)
  const label = outlining ? "Width" : "Size"
  const value = outlining
    ? `${shapeOptions.strokeWidth} px`
    : `${(tipRadius * 2).toFixed(1)} px`

  return (
    <Popover.Root modal>
      <Popover.Trigger asChild>
        <IconButton
          label={`${label}: ${value}`}
          className="size-7 rounded-full border-ink/30"
        >
          <span
            aria-hidden
            className="rounded-full bg-ink"
            style={{
              width: disc,
              height: disc,
              // Never quite clear, or there would be no dot to read it by.
              opacity:
                outlining || smudging
                  ? 1
                  : Math.max(0.15, tip.rendering.opacity),
            }}
          />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          aria-label={`${label} adjustment`}
          className="w-56"
        >
          {outlining ? (
            <SliderSetting
              label="Outline width"
              value={shapeOptions.strokeWidth}
              min={1}
              max={64}
              step={1}
              unit="px"
              disabled={!shapeOptions.stroke}
              onChange={(strokeWidth) =>
                void engine
                  .dispatch({ type: "setShapeStyle", strokeWidth })
                  .catch(() => {})
              }
            />
          ) : (
            <SliderSetting
              label="Size"
              value={tipRadius}
              min={MIN_RADIUS}
              max={MAX_RADIUS}
              step={0.5}
              scale={2}
              decimals={1}
              unit="px"
              onChange={(next) =>
                void engine.dispatch({
                  type: smudging
                    ? "setSmudge"
                    : snapshot.tool === "eraser"
                      ? "setEraser"
                      : "setBrush",
                  radius: next,
                })
              }
            />
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
