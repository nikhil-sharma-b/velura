import {
  isArtBrushKind,
  type PatternSource,
  type PatternSourceArt,
  type ProfileParams,
  type VectorBrush,
} from "@/engine/brush/vector-brush"

/**
 * What the vector brush editor knows of a brush: which settings have moved
 * from the saved one, which reach the brush at all, and how the settings with
 * a wide range lie along their sliders.
 */

/**
 * How the id of a brush made from shapes begins until it is saved. No shipped
 * or stored brush has one like it.
 */
export const UNSAVED_BRUSH = "unsaved:"

export const isNewBrush = (brush: VectorBrush) =>
  brush.id.startsWith(UNSAVED_BRUSH)

/** `base`, or with the first number after it that no brush has. */
export function freeName(base: string, taken: readonly string[]): string {
  if (!taken.includes(base)) return base
  for (let suffix = 2; ; suffix++)
    if (!taken.includes(`${base} ${suffix}`)) return `${base} ${suffix}`
}

export type ShapeRole = "tile" | "start" | "end"

export const roleOf = (source: PatternSource, id: string): ShapeRole =>
  source.start?.includes(id)
    ? "start"
    : source.end?.includes(id)
      ? "end"
      : "tile"

/** `source` with the shape `id` given `role`, and no other. */
export function assignRole(
  source: PatternSource,
  id: string,
  role: ShapeRole
): PatternSource {
  const others = (ids?: readonly string[]) =>
    (ids ?? []).filter((other) => other !== id)
  const put = (end: "start" | "end") =>
    role === end ? [...others(source[end]), id] : others(source[end])
  return { ...source, start: put("start"), end: put("end") }
}

/** The shape the axis runs along, if it was drawn. */
export const drawnAxis = (source: PatternSource): string | null =>
  typeof source.axis === "object" ? source.axis.drawn : null

/** Whether `made` leaves any art to repeat between the caps. */
export function keepsATile(
  { shapes }: PatternSourceArt,
  made: PatternSource
): boolean {
  const axis = drawnAxis(made)
  return shapes.some(
    (shape) =>
      shape.id !== axis &&
      shape.paths.length > 0 &&
      roleOf(made, shape.id) === "tile"
  )
}

/** A setting of a vector brush, as a dot or a disabled control goes by. */
export type VectorSetting =
  | Exclude<keyof ProfileParams, "taper">
  | "startTaper"
  | "endTaper"
  | "nib"
  | "fit"
  | "cornerStyle"
  | "axis"
  | `shape:${string}`
  | "spacing"
  | "size"
  | "sizeJitter"
  | "rotationJitter"
  | "offsetJitter"
  | "align"

/** A brush's settings by name, so that two brushes are compared one way. */
function settingsOf(brush: VectorBrush): Map<VectorSetting, unknown> {
  const { taper, ...params } = brush.params
  const settings = new Map<VectorSetting, unknown>(
    Object.entries(params) as [VectorSetting, unknown][]
  )
  settings.set("startTaper", taper.start)
  settings.set("endTaper", taper.end)
  settings.set("nib", brush.kind === "calligraphy")
  if (brush.kind === "pattern") {
    const { mode, corners, source } = brush.pattern
    settings.set("fit", mode)
    settings.set("cornerStyle", corners)
    if (source) {
      const axis = drawnAxis(source.made)
      settings.set("axis", axis ?? source.made.axis ?? "horizontal")
      for (const { id } of source.shapes)
        settings.set(`shape:${id}`, roleOf(source.made, id))
    }
  }
  if (brush.kind === "scatter") {
    const { spacing, size, sizeJitter, rotationJitter, offsetJitter, align } =
      brush.scatter
    settings.set("spacing", spacing)
    settings.set("size", size)
    settings.set("sizeJitter", sizeJitter)
    settings.set("rotationJitter", rotationJitter)
    settings.set("offsetJitter", offsetJitter)
    settings.set("align", align)
  }
  return settings
}

/** The settings in which `brush` differs from `saved`. A name is not one. */
export function changedVectorSettings(
  saved: VectorBrush,
  brush: VectorBrush
): ReadonlySet<VectorSetting> {
  const was = settingsOf(saved)
  const is = settingsOf(brush)
  return new Set(
    [...new Set([...was.keys(), ...is.keys()])].filter(
      (setting) => was.get(setting) !== is.get(setting)
    )
  )
}

/**
 * The settings of the width and texture that a brush drawing shapes of its own
 * along the stroke has no use for.
 */
const LOST_TO_ART: ReadonlySet<VectorSetting> = new Set<VectorSetting>([
  "pressureCurve",
  "minWidth",
  "startTaper",
  "endTaper",
  "caps",
  "tremor",
  "wiggle",
  "grainPressure",
  "pressureTone",
])

/** What the pen's pressure drives, or is nothing without. */
const BY_PRESSURE: ReadonlySet<VectorSetting> = new Set<VectorSetting>([
  "pressureCurve",
  "thinning",
  "minWidth",
])

/** Whether a setting under Width or Texture does anything for `brush`. */
export function reachesBrush(
  brush: VectorBrush,
  setting: VectorSetting
): boolean {
  if (isArtBrushKind(brush.kind) && LOST_TO_ART.has(setting)) return false
  if (!brush.params.pressure && BY_PRESSURE.has(setting)) return false
  // A nib's edge is its minimum width, set under Nib.
  return !(brush.kind === "calligraphy" && setting === "minWidth")
}

/** How a setting lies along its slider, which runs from 0 to 1. */
export type SliderCurve = Readonly<{
  toPosition(value: number): number
  fromPosition(position: number): number
}>

/** By ratio: each equal move multiplies the value by the same. */
export const byRatio = (min: number, max: number): SliderCurve => ({
  toPosition: (value) => Math.log(value / min) / Math.log(max / min),
  fromPosition: (position) => min * (max / min) ** position,
})

/** By the square: from nothing, and finer the nearer it is to nothing. */
export const bySquare = (max: number): SliderCurve => ({
  toPosition: (value) => Math.sqrt(value / max),
  fromPosition: (position) => max * position * position,
})

/** How finely a slider on a curve is moved. */
export const CURVE_STEP = 0.001

/**
 * The value a move to `position` asks for, in whole steps. A move too small to
 * reach the next step still takes it, so that no arrow key is ever idle.
 */
export function valueAt(
  curve: SliderCurve,
  position: number,
  { value, min, max, step }: Record<"value" | "min" | "max" | "step", number>
): number {
  const whole = (n: number) => Number((Math.round(n / step) * step).toFixed(6))
  const moved = position - curve.toPosition(value)
  let next = whole(curve.fromPosition(position))
  if (moved !== 0 && Math.sign(next - value) !== Math.sign(moved))
    next = whole(value + Math.sign(moved) * step)
  return Math.min(max, Math.max(min, next))
}
