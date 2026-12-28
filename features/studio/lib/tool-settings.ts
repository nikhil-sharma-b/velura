import {
  type EngineCommand,
  type EngineSnapshot,
  isVectorTool,
  type ShapeStyle,
  type Tool,
  toolShapeStyle,
} from "@/engine"

import { findSummary } from "./layer-tree"

/** One press of a size key. */
const SIZE_STEP = 1.15
/** How far along the brush dot, in CSS px, a drag goes for one such step. */
const DRAG_PER_STEP = 8

/** A tip's diameter, in document pixels. */
const TIP = { min: 1, max: 400, step: 1 } as const
export const LARGEST_TIP = TIP.max
/** An outline's width, in document pixels. */
export const OUTLINE_WIDTH = { min: 1, max: 64, step: 1 } as const

type Range = Readonly<{ value: number; min: number; max: number; step: number }>

/**
 * A number the tool in the hand is set by, and the command that sets it: one
 * place for the brush dot, its card and the size keys, so they never set
 * different things.
 */
export type ToolNumber = Range &
  Readonly<{
    label: string
    /** The tool has nothing it applies to, as a shape with no outline. */
    disabled: boolean
    /** The selected objects differ in it, and setting it sets them all. */
    mixed?: boolean
    set(value: number): EngineCommand
  }>

type HandSettings = Pick<
  EngineSnapshot,
  "brush" | "eraser" | "selectionStyle" | "shapeStyle" | "smudge" | "tool"
>

/**
 * The selected objects' style, or with none selected what the tool gives: a
 * line or a brush stroke is outlined whatever the style says.
 */
export const shapeStyleOf = (
  snapshot: Pick<HandSettings, "selectionStyle" | "shapeStyle" | "tool">
): ShapeStyle =>
  snapshot.selectionStyle ?? toolShapeStyle(snapshot.tool, snapshot.shapeStyle)

const isMixed = (
  { selectionStyle }: Pick<HandSettings, "selectionStyle">,
  key: keyof ShapeStyle
) => !!selectionStyle?.mixed.includes(key)

/**
 * What the next shape is given, as the vector bar shows it. A line takes no
 * fill, but is always outlined; the fill set stays set for the shapes after.
 */
export const nextShapeStyle = (tool: Tool, style: ShapeStyle): ShapeStyle =>
  tool === "line" && !style.stroke ? { ...style, stroke: true } : style

/** What a mark lands in: the active layer's mask, its shapes, or its paint. */
export function markTarget({
  activeLayerId,
  layers,
  maskedGroupId,
  paintingMask,
}: Pick<
  EngineSnapshot,
  "activeLayerId" | "layers" | "maskedGroupId" | "paintingMask"
>) {
  const layer = findSummary(layers, activeLayerId)
  const intoMask = paintingMask && (!!maskedGroupId || !!layer?.mask)
  return { intoMask, onVectorLayer: layer?.kind === "vector" && !intoMask }
}

/**
 * How large the tool in the hand marks: across its tip, or for a vector tool
 * the width of the outline it gives.
 */
export function toolSize(snapshot: HandSettings): ToolNumber {
  if (isVectorTool(snapshot.tool)) {
    const { stroke, strokeWidth } = shapeStyleOf(snapshot)
    return {
      ...OUTLINE_WIDTH,
      // The vector brush draws nothing else, so there it is simply its size.
      label: snapshot.tool === "pressure" ? "Size" : "Outline width",
      value: strokeWidth,
      disabled: !stroke,
      mixed: isMixed(snapshot, "strokeWidth"),
      set: (width) => ({ type: "setShapeStyle", strokeWidth: width }),
    }
  }
  const [type, radius] =
    snapshot.tool === "smudge"
      ? (["setSmudge", snapshot.smudge.radius] as const)
      : snapshot.tool === "eraser"
        ? (["setEraser", snapshot.eraser.shape.radius] as const)
        : (["setBrush", snapshot.brush.shape.radius] as const)
  return {
    ...TIP,
    label: "Size",
    value: radius * 2,
    disabled: false,
    set: (diameter) => ({ type, radius: diameter / 2 }),
  }
}

/**
 * How much of what is beneath the tool's mark it covers, from 0 to 1. Smudge
 * lays nothing down, so for it this is how hard it drags what is there.
 */
export function toolOpacity(snapshot: HandSettings): ToolNumber {
  const share = { min: 0, max: 1, step: 0.01, disabled: false } as const
  if (isVectorTool(snapshot.tool)) {
    const { fill, stroke, opacity } = shapeStyleOf(snapshot)
    return {
      ...share,
      label: "Opacity",
      value: opacity,
      disabled: !!snapshot.selectionStyle && !fill && !stroke,
      mixed: isMixed(snapshot, "opacity"),
      set: (next) => ({ type: "setShapeStyle", opacity: next }),
    }
  }
  if (snapshot.tool === "smudge")
    return {
      ...share,
      label: "Strength",
      value: snapshot.smudge.strength,
      set: (strength) => ({ type: "setSmudge", strength }),
    }
  const erasing = snapshot.tool === "eraser"
  return {
    ...share,
    label: "Opacity",
    value: (erasing ? snapshot.eraser : snapshot.brush).rendering.opacity,
    set: (opacity) => ({ type: erasing ? "setEraser" : "setBrush", opacity }),
  }
}

/**
 * The size one press of a size key leads to, or nothing at the end of the
 * range. Multiplied, because the step an artist wants between 2px and 3px is
 * not the step they want between 100px and 101px.
 */
export function steppedSize(
  { value, min, max, step }: Range,
  direction: 1 | -1
): number | undefined {
  // A step under a pixel would make the key look dead at the small end.
  if (direction > 0)
    return value < max
      ? Math.min(max, Math.max(value * SIZE_STEP, value + step))
      : undefined
  return value > min
    ? Math.max(min, Math.min(value / SIZE_STEP, value - step))
    : undefined
}

/**
 * The size a drag of `dx` CSS px along the brush dot leads to, from the one it
 * started at: the size keys' steps, run together.
 */
export function draggedSize(
  { value, min, max, step }: Range,
  dx: number
): number {
  const size = value * SIZE_STEP ** (dx / DRAG_PER_STEP)
  return Math.min(max, Math.max(min, Math.round(size / step) * step))
}

/**
 * What stands in the way of the brush editor for the tool in the hand, in a
 * word or two, or nothing: it shapes the paint brush, which these do not use.
 */
export const editorRefusal = (tool: Tool): string | null =>
  tool === "eraser"
    ? "Eraser"
    : tool === "pressure"
      ? "Vector brush"
      : isVectorTool(tool)
        ? "Vector tool"
        : null
