import type { ImagePlacement } from "@/engine"

/** A turn as the bar reads it: whole degrees either way of upright. */
export function degreesOf(rotation: number): number {
  const degrees = Math.round((rotation * 180) / Math.PI) % 360
  if (degrees > 180) return degrees - 360
  if (degrees <= -180) return degrees + 360
  // Never "-0".
  return degrees || 0
}

/**
 * The box at another width or height, its top left corner where it was. It
 * grows along its own edges, so a turned box grows as its handles would drag
 * it.
 */
export function resizedPlacement(
  placement: ImagePlacement,
  { width = placement.width, height = placement.height }
): ImagePlacement {
  const dx = (width - placement.width) / 2
  const dy = (height - placement.height) / 2
  const cos = Math.cos(placement.rotation)
  const sin = Math.sin(placement.rotation)
  return {
    ...placement,
    x: placement.x + dx * cos - dy * sin,
    y: placement.y + dx * sin + dy * cos,
    width,
    height,
  }
}
