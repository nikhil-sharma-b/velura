import { decodeTransfer, srgbToWorking } from "../color/display-transform"
import type { LinearColor, TiledLayer } from "./tiled-layer"

/** The canvas backdrop, authored as sRGB bytes and held in the working space. */
export const BACKGROUND = srgbToWorking([
  decodeTransfer(255 / 255),
  decodeTransfer(255 / 255),
  decodeTransfer(255 / 255),
])

/**
 * What surrounds the authored document until a host says otherwise: the light
 * theme's paper (DESIGN.md → Tokens), so a painting lies on a larger sheet.
 * The studio hands over its theme's own with `surround` and `setSurround`.
 */
export const WORKSPACE_BACKGROUND = srgbToWorking([
  decodeTransfer(244 / 255),
  decodeTransfer(240 / 255),
  decodeTransfer(232 / 255),
])

/**
 * Fully saturated working-space green. It lies outside sRGB, so a wide-gamut
 * display shows it as a colour sRGB cannot reach and a narrow one clips it.
 */
const WIDE_GREEN: LinearColor = [0, 1, 0, 1]

/** Half-transparent warm orange, premultiplied, to exercise linear compositing. */
const HALF_ORANGE: LinearColor = [0.8 * 0.5, 0.3 * 0.5, 0.05 * 0.5, 0.5]

export const SHAPES = [
  { rect: { x: 8, y: 4, width: 24, height: 12 }, color: WIDE_GREEN },
  { rect: { x: 36, y: 4, width: 20, height: 12 }, color: HALF_ORANGE },
] as const

/**
 * The hardcoded content of a new document, painted into a layer's own surface.
 * Nothing here is drawable yet; it exists so the storage and colour
 * foundations render something an eye and a golden image can check.
 */
export function seedScene(surface: TiledLayer): void {
  for (const shape of SHAPES) surface.fillRect(shape.rect, shape.color)
}
