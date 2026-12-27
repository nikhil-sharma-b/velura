import {
  type Brush,
  brushSpacing,
  isBlender,
  thrownScatter,
} from "@/engine/brush/brush"
import {
  evaluateDynamics,
  NEUTRAL_STAMP_CONTEXT,
  NEUTRAL_STAMP_PARAMS,
  type StampContext,
  type StampParams,
} from "@/engine/brush/dynamics"
import type { Accumulation } from "@/engine/brush/round-brush"
import { createScatterPlacer, MAX_SCATTER_COUNT } from "@/engine/brush/scatter"

/**
 * The preview stroke of the brush editor (D32), as data.
 *
 * The dynamics graph is a pure function of a brush and a dab's context, which
 * is what lets a preview be computed here rather than drawn by the engine: no
 * device, no document, no stroke in flight, and — because nothing here touches
 * the GPU — no cost to recomputing it on every drag of a slider. The component
 * that paints these dabs is a 2D canvas and nothing more.
 *
 * What this is *not* is a second renderer. It shows what the graph does to a
 * dab over a plausible stroke; the true look of a tip texture, the paper's
 * bite and the accumulation of overlapping dabs belong to the canvas itself,
 * and the editor's job is to make the shape of a brush legible enough that it
 * is dialled in by eye rather than by trial and error on the work.
 *
 * It shows size, flow, opacity, angle, roundness, scatter, per-dab colour and
 * the paper's bite. A wet brush is shown laying its colour; what it drags
 * needs paint under it, which this box does not have. One that lays nothing
 * is drawn by its pickup, so a blender is still a stroke on the shelf.
 */

export type PreviewDab = {
  /** Centre in the preview box, in its own pixels. */
  x: number
  y: number
  radius: number
  /** Opacity of this one dab: the brush's flow, as the graph modulated it. */
  opacity: number
  /** Rotation of the tip, as a turn clockwise. */
  angle: number
  /** Width against length, in (0, 1]. */
  roundness: number
  /** Colour offsets, already scaled by the brush's colour section. */
  hue: number
  saturation: number
  lightness: number
}

export type BrushPreview = {
  dabs: PreviewDab[]
  /** Opacity of the whole stroke, applied once — never per dab (D27). */
  opacity: number
  accumulation: Accumulation
  /** How hard the paper bites, or zero for a brush drawing on a smooth one. */
  grainDepth: number
  /** Whether any dab's colour moves, so the preview has a colour to show it on. */
  tinted: boolean
}

export type PreviewBox = { width: number; height: number }

/** How far the stroke bows across the box, as a fraction of its height. */
const BOW = 0.3
/** The widest a dab is drawn, its radius as a fraction of the box's height. */
const WIDEST = 0.3
/** Margin at each end, so a tapered stroke is not clipped by the box. */
const MARGIN = 0.08
/** Steps the path is walked in to measure it. Well under a pixel of error. */
const WALK_STEPS = 512
/**
 * Scatter is seeded like a canvas stroke, but always with this, for the same
 * reason `randomAt` is fixed: a redraw must not reshuffle the dabs.
 */
const SCATTER_SEED = 1

/**
 * A pressure profile with a press, a body and a release: what a mark actually
 * looks like, rather than the flat one a mouse would give. The body sits at
 * full force, so an unmodulated brush previews at exactly its own radius.
 */
export function pressureAt(progress: number): number {
  const ramp = 0.25
  if (progress < ramp) return progress / ramp
  if (progress > 1 - ramp) return (1 - progress) / ramp
  return 1
}

/**
 * A fresh value per dab that is nonetheless the same on every redraw. A real
 * stroke's randomness is genuinely random; a preview's may not be, or the
 * stroke would reshuffle itself under a slider that has nothing to do with it.
 */
function randomAt(index: number): number {
  const h = Math.imul(index + 1, 0x27d4eb2d) ^ 0x165667b1
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** The point at `t` along the bowed path, and the heading there. */
export function pathAt(t: number, box: PreviewBox, bow = BOW) {
  const left = box.width * MARGIN
  const span = box.width * (1 - MARGIN * 2)
  const turn = t * Math.PI * 2
  const amplitude = box.height * bow
  return {
    x: left + span * t,
    y: box.height / 2 - Math.sin(turn) * amplitude,
    // The path's own tangent, so `direction` means the same thing on the
    // preview as it does on the canvas.
    direction: Math.atan2(-Math.cos(turn) * amplitude * Math.PI * 2, span),
  }
}

/** Cumulative length along the path, sampled evenly in `t`. */
function walk(box: PreviewBox, bow: number): number[] {
  const lengths = [0]
  let previous = pathAt(0, box, bow)
  for (let step = 1; step <= WALK_STEPS; step++) {
    const point = pathAt(step / WALK_STEPS, box, bow)
    lengths.push(
      lengths[step - 1] + Math.hypot(point.x - previous.x, point.y - previous.y)
    )
    previous = point
  }
  return lengths
}

/**
 * The `t` at which the path has run `distance`.
 *
 * Dabs are spaced along the path's *length*, not along its parameter, for the
 * same reason the stroke pipeline resamples by arc length: even spacing in `t`
 * would bunch the dabs where the curve is shallow and stretch them where it
 * turns, which is exactly the artefact spacing exists to avoid.
 */
function atDistance(lengths: number[], distance: number): number {
  let low = 0
  let high = lengths.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (lengths[mid] < distance) low = mid + 1
    else high = mid
  }
  if (low === 0) return 0
  const before = lengths[low - 1]
  const span = lengths[low] - before
  const within = span > 0 ? (distance - before) / span : 0
  return (low - 1 + within) / WALK_STEPS
}

/**
 * The stroke a brush would draw across `box`.
 *
 * The radius is capped to what the box can show, and a wide stroke bows less,
 * so that its edges stay in it. A preview that silently overflows tells the
 * artist less than one that stays a stroke, and the size itself is said beside
 * it.
 */
export function previewStroke(brush: Brush, box: PreviewBox): BrushPreview {
  const cap = box.height * WIDEST
  const scale = Math.min(1, cap / Math.max(1e-6, brush.shape.radius))
  const radius = brush.shape.radius * scale
  // Spacing is scaled with the radius rather than taken from it, so a preview
  // of an oversized brush thins its dabs exactly as the canvas would.
  const spacing = Math.max(0.5, brushSpacing(brush) * scale)
  const bow = Math.min(BOW, 0.5 - radius / box.height)
  const lengths = walk(box, bow)
  const arc = lengths[lengths.length - 1]
  const count = Math.max(2, Math.floor(arc / spacing) + 1)
  // The last dab lands at the end of the path, so the stroke fills the box
  // whatever the spacing divides into.
  const step = arc / (count - 1)
  // A wet stroke goes straight onto the layer (D41), each dab mixed over the
  // last by its flow: there is no stroke opacity to apply and no coverage to
  // take, whatever the brush still holds for when it is dry again. Nor is a
  // wet dab's colour moved, so the preview leaves that out; it is thrown as
  // a dry one is, one dab at a time along the step (live brushes 29), unless
  // the brush is a blender, which keeps to the path.
  const wet = !!brush.rendering.wet
  // A blender lays nothing, and a stroke of nothing says nothing about it. It
  // is shown by what it would drag instead: its pickup, as the graph moves it.
  const blender = isBlender(brush) ? brush.rendering.wet : undefined
  // A fluid brush with no flow lays water and no pigment (D42), and is shown
  // by that water for the same reason.
  // A blot lays nothing either (fluid brushes 17), and is shown by how much
  // of the water it takes.
  const water =
    brush.rendering.fluid && brush.rendering.flow === 0
      ? brush.rendering.fluid.water
      : undefined
  const blot = brush.rendering.blot
  const params: StampParams = { ...NEUTRAL_STAMP_PARAMS }
  const context: StampContext = { ...NEUTRAL_STAMP_CONTEXT }
  const dabs: PreviewDab[] = []
  const scatter = createScatterPlacer()
  scatter.begin(SCATTER_SEED)
  const offsets = new Float32Array(MAX_SCATTER_COUNT * 2)
  for (let index = 0; index < count; index++) {
    const progress = index / (count - 1)
    const point = pathAt(atDistance(lengths, index * step), box, bow)
    context.pressure = pressureAt(progress)
    // Speed follows the same profile: a stroke is fastest through its body.
    context.velocity = pressureAt(progress)
    context.direction = (((point.direction / (Math.PI * 2)) % 1) + 1) % 1
    context.random = randomAt(index)
    context.strokeProgress = progress
    evaluateDynamics(brush.dynamics, context, params)
    const dab = {
      radius: Math.min(radius * params.size, cap),
      opacity: blender
        ? blender.pickup * params.pickup
        : water !== undefined
          ? water * params.water
          : (blot?.water ?? 1) * brush.rendering.flow * params.flow,
      angle: brush.shape.angle + params.angle,
      roundness: brush.shape.roundness * params.roundness,
      hue: wet ? 0 : params.hue * (brush.color?.hue ?? 1),
      saturation: wet ? 0 : params.saturation * (brush.color?.saturation ?? 1),
      lightness: wet ? 0 : params.lightness * (brush.color?.lightness ?? 1),
    }
    const thrown = scatter.place(
      thrownScatter(brush),
      params.scatter,
      dab.radius,
      context.direction,
      offsets,
      wet ? 1 : undefined
    )
    for (let i = 0; i < thrown; i++)
      dabs.push({
        ...dab,
        x: point.x + offsets[i * 2],
        y: point.y + offsets[i * 2 + 1],
      })
  }
  return {
    dabs,
    opacity: wet ? 1 : brush.rendering.opacity,
    accumulation: wet ? "buildup" : brush.rendering.accumulation,
    grainDepth: brush.grain?.depth ?? 0,
    tinted: dabs.some(
      (dab) => dab.hue !== 0 || dab.saturation !== 0 || dab.lightness !== 0
    ),
  }
}

function hueToRgb(p: number, q: number, t0: number): number {
  const t = t0 - Math.floor(t0)
  if (t < 1 / 6) return p + (q - p) * 6 * t
  if (t < 0.5) return q
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
  return p
}

/**
 * A colour moved by a dab's offsets, as `engine/shaders/hsl.ts` moves it:
 * hue in turns, saturation scaled, lightness leaning to white or black. The
 * shader works in linear light and this in the preview's own, which is close
 * enough to judge jitter by.
 */
export function adjustHsl(
  [r, g, b]: readonly [number, number, number],
  hue: number,
  saturation: number,
  lightness: number
): [number, number, number] {
  const high = Math.max(r, g, b)
  const low = Math.min(r, g, b)
  const l = (high + low) / 2
  let h = 0
  let s = 0
  const d = high - low
  if (d > 1e-6) {
    s = l <= 0.5 ? d / (high + low) : d / (2 - high - low)
    if (high === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (high === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  h += hue
  s = Math.min(1, Math.max(0, s * (1 + saturation)))
  let out: [number, number, number] = [l, l, l]
  if (s > 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    out = [
      hueToRgb(p, q, h + 1 / 3),
      hueToRgb(p, q, h),
      hueToRgb(p, q, h - 1 / 3),
    ]
  }
  if (lightness > 0) out = out.map((v) => v + (1 - v) * lightness) as typeof out
  if (lightness < 0) out = out.map((v) => v * (1 + lightness)) as typeof out
  return out
}
