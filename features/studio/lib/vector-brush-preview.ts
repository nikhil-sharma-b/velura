import { pencilShade, type VectorBrush } from "@/engine/brush/vector-brush"
import { fitPressureStroke } from "@/engine/doc/vector-path"
import { type Mesh, tessellateObject } from "@/engine/geom/tessellate"
import { GRAIN_CUT } from "@/engine/shaders/grain"

import { pathAt, pressureAt, type PreviewBox } from "./brush-preview"

/**
 * How wide the stroke is, as a share of the box's height. A vector brush has
 * no width of its own to show: the tool gives it one.
 */
const WIDTH = 0.25
const SAMPLES = 64
/** How far the fitted spine may stray from the path, in CSS px. */
const TOLERANCE = 0.25
/** How much finer than a CSS px curves are cut, for a screen denser than one. */
const DETAIL = 4
/** Always this, so a redraw does not reshuffle a brush that varies. */
const SEED = 1

export type VectorBrushPreview = Readonly<{
  /**
   * Triangles in the box's own pixels, two numbers a corner, to be filled
   * together by the nonzero rule.
   */
  triangles: Float32Array
  /** What the paper and a light touch leave of the ink, over the stroke. */
  opacity: number
}>

/** The engine's own mesh for a stroke of `width` along the preview's path. */
function meshOf(
  brush: VectorBrush,
  box: PreviewBox,
  width: number
): Mesh | null {
  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const { x, y } = pathAt(i / SAMPLES, box)
    return { x, y, pressure: pressureAt(i / SAMPLES) }
  })
  return tessellateObject(
    {
      id: brush.id,
      geometry: fitPressureStroke(samples, width, undefined, TOLERANCE),
      transform: [1, 0, 0, 1, 0, 0],
      style: {
        fill: null,
        stroke: {
          color: "#000000",
          opacity: 1,
          width,
          cap: "round",
          join: "round",
        },
      },
      brush: { definition: brush, seed: SEED },
    },
    DETAIL
  ).stroke
}

/**
 * The most a stroke may be scaled by to stay in the box: art scattered off
 * the spine, or taller than the stroke is wide, can reach out of it.
 */
function fitting({ bounds }: Mesh, box: PreviewBox): number {
  if (!bounds) return 1
  const spine = Array.from(
    { length: SAMPLES + 1 },
    (_, i) => pathAt(i / SAMPLES, box).y
  )
  const top = Math.min(...spine)
  const bottom = Math.max(...spine)
  return Math.min(
    1,
    top / Math.max(top - bounds.minY, 1e-6),
    (box.height - bottom) / Math.max(bounds.maxY - bottom, 1e-6)
  )
}

/**
 * Every triangle turned the same way, so that overlapping ones never cancel:
 * a stroke covers what any one of them does, where the art of a pattern or
 * scatter brush already goes by its outlines' own turns.
 */
function turnedAlike({ vertices, rule }: Mesh): Float32Array {
  if (rule !== "union") return vertices
  const turned = vertices.slice()
  for (let i = 0; i < turned.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = turned.subarray(i, i + 6)
    if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) < 0)
      turned.set([cx, cy, bx, by], i + 2)
  }
  return turned
}

/**
 * How much ink the brush leaves, in one number for the whole stroke, as an
 * SVG export writes it: the box has no paper to show the tooth on.
 */
function inkLeft(brush: VectorBrush, weights: Float32Array | undefined) {
  const { params } = brush
  const calligraphy = brush.kind === "calligraphy"
  const left = (weight: number) => {
    const { depth, tone } = pencilShade(params, weight, calligraphy)
    return tone * (1 - depth * GRAIN_CUT)
  }
  if (!weights?.length || (!params.grainPressure && !params.pressureTone))
    return 1 - params.grain * GRAIN_CUT
  return weights.reduce((sum, weight) => sum + left(weight), 0) / weights.length
}

/**
 * The stroke a vector brush would draw across `box`: along the same path and
 * with the same hand as a paint brush's preview, and by the engine's own
 * outline, so what the brush does to a line is seen before it is picked.
 */
export function previewVectorStroke(
  brush: VectorBrush,
  box: PreviewBox
): VectorBrushPreview {
  const width = box.height * WIDTH
  const wide = meshOf(brush, box, width)
  if (!wide) return { triangles: new Float32Array(), opacity: 1 }
  const scale = fitting(wide, box)
  const mesh = scale < 1 ? (meshOf(brush, box, width * scale) ?? wide) : wide
  return { triangles: turnedAlike(mesh), opacity: inkLeft(brush, mesh.weights) }
}
