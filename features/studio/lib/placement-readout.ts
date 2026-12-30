import {
  type ImagePlacement,
  movedPlacement,
  placementExtent,
  rotatedPlacement,
} from "@/engine"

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

/**
 * Where the box is, as the bar reads it: the top left corner of the upright box
 * round it, in whole pixels. That is its own top left corner until it is turned,
 * and the one seen there after a quarter turn.
 */
export function cornerOf(placement: ImagePlacement): { x: number; y: number } {
  const { x, y } = placementExtent(placement)
  // Never "-0".
  return { x: Math.round(x) || 0, y: Math.round(y) || 0 }
}

/** The box moved to put that corner at `x`, at `y` or both. */
export function placedAt(
  placement: ImagePlacement,
  { x, y }: { x?: number; y?: number }
): ImagePlacement {
  const corner = placementExtent(placement)
  return movedPlacement(placement, {
    dx: x === undefined ? 0 : x - corner.x,
    dy: y === undefined ? 0 : y - corner.y,
  })
}

/** The box turned a quarter clockwise about its pivot. */
export function quarterTurned(placement: ImagePlacement): ImagePlacement {
  const turned = placement.rotation + Math.PI / 2
  // Held near upright, so that four turns come back to where they began.
  return rotatedPlacement(
    placement,
    turned > Math.PI ? turned - 2 * Math.PI : turned
  )
}
