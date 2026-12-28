import {
  type Brush,
  type BrushColor,
  type BrushBlot,
  type BrushFluid,
  type BrushGrain,
  type BrushRendering,
  type BrushShape,
  type BrushWet,
  DEFAULT_BLOT,
  DEFAULT_FLUID,
  DEFAULT_WET_PICKUP,
} from "@/engine/brush/brush"
import {
  type BrushScatter,
  MAX_SCATTER_AMOUNT,
  NO_SCATTER,
} from "@/engine/brush/scatter"
import {
  type DynamicsTarget,
  isOffsetTarget,
  type Modulator,
} from "@/engine/brush/dynamics"
import { LINEAR_CURVE } from "@/engine/brush/curve"
import type { EngineCommand } from "@/engine"

/**
 * The working brush of the editor (D32): the brush in the hand, held apart
 * from the brush that was saved.
 *
 * An editor that wrote straight through to the library would make every drag
 * of a slider a permanent change to the artist's brush; one that only wrote on
 * save could not show the edit on the canvas. So there are two brushes, and
 * this module owns the difference between them: `editBrush` produces the next
 * working brush, `brushCommand` is how it reaches the engine, and
 * `isBrushEdited` is what Save and Reset are lit by, with `changedSettings` for
 * which settings the difference is in.
 *
 * Everything here is a pure function of plain data. A brush is data (D23), so
 * a draft is too, and the editor's state is one `Brush` and nothing else.
 */

/** A `setBrush`, narrowed out of the command union the engine accepts. */
export type SetBrushCommand = Extract<EngineCommand, { type: "setBrush" }>

/**
 * What one control changes. Sections are patched rather than replaced, so a
 * slider that owns the radius need not know the rest of the shape — which is
 * the same bargain `setBrush` itself makes with its callers.
 */
export type BrushEdit = {
  shape?: Partial<Omit<BrushShape, "tipTextureId">> & {
    /** Null restores the procedural disc, as `setBrush` reads it. */
    tipTextureId?: string | null
  }
  /** Null takes the grain away: the brush draws on a smooth surface again. */
  grain?: BrushGrain | null
  rendering?: Partial<Omit<BrushRendering, "wet" | "fluid" | "blot">> & {
    /** Null dries the brush: it draws through the stroke buffer again. */
    wet?: BrushWet | null
    /** Null takes the water away, as null does for wet. */
    fluid?: BrushFluid | null
    /** Null takes the blot away, as null does for wet. */
    blot?: BrushBlot | null
  }
  /** Null, or one that throws nothing, takes the section away. */
  scatter?: BrushScatter | null
  /** Null, or unit scales, takes the section away. */
  color?: BrushColor | null
  dynamics?: Modulator[]
}

export const UNIT_COLOR: BrushColor = { hue: 1, saturation: 1, lightness: 1 }

/** How a paper bites when it is first put under a brush. */
export const NEW_GRAIN: Omit<BrushGrain, "textureId"> = {
  scale: 1,
  depth: 0.6,
  movement: 0,
}

/** Whether two flat sections hold the same numbers and words. */
function sameSection<T extends object>(a: T, b: T): boolean {
  return Object.keys(b).every((key) => a[key as keyof T] === b[key as keyof T])
}

/**
 * A section with the patch's named fields over it.
 *
 * A key explicitly set to `undefined` is skipped rather than spread, because a
 * patch says what changed: `{ radius: undefined }` from a control that had
 * nothing to report must leave the radius alone, not erase it.
 */
function patch<T extends object>(section: T, changes: Partial<T> = {}): T {
  const next = { ...section }
  for (const [key, value] of Object.entries(changes))
    if (value !== undefined) next[key as keyof T] = value as T[keyof T]
  return next
}

export function editBrush(brush: Brush, edit: BrushEdit): Brush {
  const next: Brush = {
    ...brush,
    shape: patch(brush.shape, edit.shape as Partial<BrushShape>),
    rendering: patch(
      brush.rendering,
      edit.rendering as Partial<BrushRendering>
    ),
    dynamics: structuredClone(edit.dynamics ?? brush.dynamics),
  }
  // Absent rather than present-and-null, on both the tip and the grain: a
  // brush has to stay exactly the JSON it round-trips as (D23), and neither
  // `null` nor `undefined` is a value that model has.
  if (edit.shape && "tipTextureId" in edit.shape && !edit.shape.tipTextureId)
    delete next.shape.tipTextureId
  // A brush is one of wet, fluid or blot (D42, fluid brushes 17), so
  // whichever the edit turns on takes the others off rather than handing the
  // engine a brush it refuses.
  const media = ["fluid", "wet", "blot"] as const
  const on = media.find((medium) => edit.rendering?.[medium])
  if (on)
    for (const medium of media) if (medium !== on) delete next.rendering[medium]
  if (next.rendering.wet) next.rendering.wet = { ...next.rendering.wet }
  else delete next.rendering.wet
  if (next.rendering.fluid) next.rendering.fluid = { ...next.rendering.fluid }
  else delete next.rendering.fluid
  if (next.rendering.blot) next.rendering.blot = { ...next.rendering.blot }
  else delete next.rendering.blot
  const grain = edit.grain === undefined ? brush.grain : edit.grain
  if (grain) next.grain = { ...grain }
  else delete next.grain
  // A section saying what its absence says is left out, so dialling scatter
  // or colour back to nothing gives back the brush that never had it.
  const scatter = edit.scatter === undefined ? brush.scatter : edit.scatter
  if (scatter && !sameSection(scatter, NO_SCATTER))
    next.scatter = { ...scatter }
  else delete next.scatter
  const color = edit.color === undefined ? brush.color : edit.color
  if (color && !sameSection(color, UNIT_COLOR)) next.color = { ...color }
  else delete next.color
  return next
}

/**
 * Scatter mappings saved before scatter had an amount (brush library 02).
 *
 * The `scatter` target was then an offset, in dab radii, and took `add` or
 * `replace`; it is now a scale on the brush's own amount. A brush without an
 * amount scatters nothing however its mappings drive it, so these draw
 * nothing until it has one. They are flagged rather than migrated silently:
 * an `add` on a brush with no amount is also what a new brush looks like
 * half-way through being set up, and rewriting that would be a surprise.
 */
export function legacyScatterMappings(brush: Brush): number[] {
  if ((brush.scatter?.amount ?? 0) > 0) return []
  return brush.dynamics.flatMap((modulator, index) =>
    modulator.target === "scatter" && modulator.mix !== "multiply"
      ? [index]
      : []
  )
}

/**
 * The legacy mappings made live again: the furthest they threw becomes the
 * amount, and each becomes a scale of it that throws a dab as far as it did.
 * An offset added to nothing is that offset, so an `add` becomes a multiply.
 */
export function convertLegacyScatter(brush: Brush): Brush {
  const legacy = new Set(legacyScatterMappings(brush))
  const reach = Math.max(
    0,
    ...[...legacy].flatMap((index) => brush.dynamics[index].range.map(Math.abs))
  )
  const amount = Math.min(MAX_SCATTER_AMOUNT, reach)
  if (amount === 0) return brush
  return editBrush(brush, {
    scatter: { ...(brush.scatter ?? NO_SCATTER), amount },
    dynamics: brush.dynamics.map((modulator, index) =>
      legacy.has(index)
        ? {
            ...modulator,
            mix: modulator.mix === "add" ? "multiply" : modulator.mix,
            range: [
              modulator.range[0] / amount,
              modulator.range[1] / amount,
            ] as const,
          }
        : modulator
    ),
  })
}

/**
 * Whether the working brush still says what the saved one says.
 *
 * Structurally, and deliberately not by serialising both: editing a brush
 * removes and re-adds optional fields, so two brushes holding identical values
 * can serialise with their keys in a different order. Comparing the text would
 * call that an edit, and the artist would be offered the chance to keep a
 * change they had already undone.
 */
export function isBrushEdited(saved: Brush, working: Brush): boolean {
  return !equalValues(spelledOut(saved), spelledOut(working))
}

/**
 * The brush with what it leaves unsaid written out, as the editor shows it: a
 * curve is straight, and a tip's frames are taken at random. How they are taken
 * goes from a round tip, which has none.
 */
function spelledOut(brush: Brush): Brush {
  const { tipSelection, ...shape } = brush.shape
  return {
    ...brush,
    shape: shape.tipTextureId
      ? { ...shape, tipSelection: tipSelection ?? "random" }
      : shape,
    dynamics: brush.dynamics.map((modulator) => ({
      ...modulator,
      curve: modulator.curve ?? LINEAR_CURVE,
    })),
  }
}

/** What a brush lays its colour as. It is one of these and never two (D42). */
export type Paint = "dry" | "wet" | "fluid" | "blot"

export function paintOf({ rendering }: Brush): Paint {
  if (rendering.fluid) return "fluid"
  if (rendering.blot) return "blot"
  return rendering.wet ? "wet" : "dry"
}

/** The edit that makes a brush one of them, wet as `wet` where that is it. */
export function paintEdit(
  paint: Paint,
  wet: BrushWet = { pickup: DEFAULT_WET_PICKUP }
): BrushEdit {
  switch (paint) {
    case "dry":
      return { rendering: { wet: null, fluid: null, blot: null } }
    case "wet":
      return { rendering: { wet } }
    case "fluid":
      return { rendering: { fluid: { ...DEFAULT_FLUID } } }
    case "blot":
      return { rendering: { blot: { ...DEFAULT_BLOT } } }
  }
}

/** One control of the editor, by what it sets. */
export type BrushSetting =
  | "tip"
  | "tipSelection"
  | "size"
  | "hardness"
  | "roundness"
  | "angle"
  | "spacing"
  | `scatter.${keyof BrushScatter}`
  | `color.${keyof BrushColor}`
  | "paper"
  | `grain.${keyof typeof NEW_GRAIN}`
  | "accumulation"
  | "opacity"
  | "flow"
  | "paint"
  | "pickup"
  | `fluid.${keyof BrushFluid}`
  | `blot.${keyof BrushBlot}`

/**
 * What each control stands at. A section the brush does not have stands where
 * the editor would show it, and one that a kind of paint brings with it is left
 * out of the others: making a brush fluid is one change, not six.
 */
function settingsOf(brush: Brush): Partial<Record<BrushSetting, unknown>> {
  const { shape, rendering, grain } = brush
  const { wet, fluid, blot } = rendering
  const scatter = brush.scatter ?? NO_SCATTER
  const color = brush.color ?? UNIT_COLOR
  return {
    tip: shape.tipTextureId ?? null,
    ...(shape.tipTextureId && { tipSelection: shape.tipSelection ?? "random" }),
    size: shape.radius,
    hardness: shape.feather,
    roundness: shape.roundness,
    angle: shape.angle,
    spacing: shape.spacing,
    "scatter.amount": scatter.amount,
    "scatter.count": scatter.count,
    "scatter.axes": scatter.axes,
    "color.hue": color.hue,
    "color.saturation": color.saturation,
    "color.lightness": color.lightness,
    paper: grain?.textureId ?? null,
    ...(grain && {
      "grain.scale": grain.scale,
      "grain.depth": grain.depth,
      "grain.movement": grain.movement,
    }),
    accumulation: rendering.accumulation,
    opacity: rendering.opacity,
    flow: rendering.flow,
    paint: paintOf(brush),
    ...(wet && { pickup: wet.pickup }),
    ...(fluid && {
      "fluid.water": fluid.water,
      "fluid.drying": fluid.drying,
      "fluid.bleed": fluid.bleed,
      "fluid.edge": fluid.edge,
      "fluid.granulation": fluid.granulation,
    }),
    ...(blot && { "blot.water": blot.water, "blot.pigment": blot.pigment }),
  }
}

/** Where a switched section starts, for a saved brush that had it off. */
const SECTION_STARTS: Partial<Record<BrushSetting, unknown>> = {
  tipSelection: "random",
  "grain.scale": NEW_GRAIN.scale,
  "grain.depth": NEW_GRAIN.depth,
  "grain.movement": NEW_GRAIN.movement,
  pickup: DEFAULT_WET_PICKUP,
  "fluid.water": DEFAULT_FLUID.water,
  "fluid.drying": DEFAULT_FLUID.drying,
  "fluid.bleed": DEFAULT_FLUID.bleed,
  "fluid.edge": DEFAULT_FLUID.edge,
  "fluid.granulation": DEFAULT_FLUID.granulation,
  "blot.water": DEFAULT_BLOT.water,
  "blot.pigment": DEFAULT_BLOT.pigment,
}

/**
 * The settings of the working brush that differ from the saved one: the ones
 * the editor puts a dot beside. Mappings are told apart by `changedMappings`.
 */
export function changedSettings(
  saved: Brush,
  working: Brush
): ReadonlySet<BrushSetting> {
  const before = { ...SECTION_STARTS, ...settingsOf(saved) }
  const now = settingsOf(working)
  return new Set(
    (Object.keys(now) as BrushSetting[]).filter(
      (setting) => now[setting] !== before[setting]
    )
  )
}

/** Which parts of a mapping are not what was saved. */
export type MappingChange = Readonly<{
  curve: boolean
  range: boolean
  mix: boolean
}>

/**
 * How each mapping of the working brush differs from the saved one, in order.
 *
 * A mapping has no name, so it is known by its input and parameter, and by
 * which of those alike it is: taking one away then leaves the others being
 * the ones they were. One that nothing saved is like is new throughout.
 */
export function changedMappings(
  saved: readonly Modulator[],
  working: readonly Modulator[]
): MappingChange[] {
  const left = [...saved]
  return working.map((modulator) => {
    const at = left.findIndex(
      ({ source, target }) =>
        source === modulator.source && target === modulator.target
    )
    const [before] = at < 0 ? [] : left.splice(at, 1)
    return {
      curve:
        !before ||
        !equalValues(
          before.curve ?? LINEAR_CURVE,
          modulator.curve ?? LINEAR_CURVE
        ),
      range: !before || !equalValues(before.range, modulator.range),
      mix: before?.mix !== modulator.mix,
    }
  })
}

function equalValues(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => equalValues(value, b[index]))
    )
  // A key holding nothing is the same as no key at all: a brush that has been
  // through a copy elsewhere may carry `tipTextureId: undefined` where another
  // simply omits it, and those are the same brush.
  const left = a as Record<string, unknown>
  const right = b as Record<string, unknown>
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) if (!equalValues(left[key], right[key])) return false
  return true
}

/**
 * The whole brush as one command.
 *
 * Every field is named, including the ones that are absent: `setBrush` leaves
 * unnamed fields alone, so a partial command could never take a tip or a grain
 * back off the engine's brush. Sending the lot is what makes the engine's
 * brush a copy of this one rather than a merge of every edit ever made.
 */
export function brushCommand(brush: Brush): SetBrushCommand {
  return {
    type: "setBrush",
    // Identity travels with it, so putting a brush from the library in the
    // hand really is that brush: what the editor titles and what the library
    // shows as selected both read the engine's brush, not a parallel note of
    // which one was clicked.
    id: brush.id,
    name: brush.name,
    radius: brush.shape.radius,
    feather: brush.shape.feather,
    roundness: brush.shape.roundness,
    angle: brush.shape.angle,
    spacing: brush.shape.spacing,
    opacity: brush.rendering.opacity,
    flow: brush.rendering.flow,
    accumulation: brush.rendering.accumulation,
    tipTextureId: brush.shape.tipTextureId ?? null,
    tipSelection: brush.shape.tipSelection ?? null,
    grain: brush.grain ? { ...brush.grain } : null,
    color: brush.color ? { ...brush.color } : null,
    scatter: brush.scatter ? { ...brush.scatter } : null,
    wet: brush.rendering.wet ? { ...brush.rendering.wet } : null,
    fluid: brush.rendering.fluid ? { ...brush.rendering.fluid } : null,
    blot: brush.rendering.blot ? { ...brush.rendering.blot } : null,
    dynamics: structuredClone(brush.dynamics),
  }
}

/**
 * A mapping the artist has just added, in a state the engine accepts.
 *
 * An offset target — one whose neutral value is zero — refuses a multiply,
 * since a scale of zero is zero however hard the pen is pressed. Choosing the
 * mix from the target here means a new mapping is never born invalid, rather
 * than being rejected the moment it is added.
 */
export function newModulator(target: DynamicsTarget): Modulator {
  return {
    source: "pressure",
    target,
    range: [0, 1],
    mix: isOffsetTarget(target) ? "add" : "multiply",
  }
}

/**
 * Hardness is what an artist adjusts; feather, in pixels of falloff inside the
 * rim, is what the shader takes. Full hardness is a hard edge and none is
 * `MAX_FEATHER` — wide enough to read as an airbrush at a usable size, narrow
 * enough that a small dab is not all rim.
 */
export const MAX_FEATHER = 8

export function hardnessOf(feather: number): number {
  return 1 - Math.min(1, Math.max(0, feather / MAX_FEATHER))
}

export function featherOf(hardness: number): number {
  return (1 - Math.min(1, Math.max(0, hardness))) * MAX_FEATHER
}
