import type { BlendMode } from "@/engine"

/**
 * The blend modes as the list shows them, a line between the groups: as it is,
 * darker, lighter, more contrast, difference and colour.
 */
export const BLEND_GROUPS: readonly (readonly BlendMode[])[] = [
  ["normal"],
  ["multiply", "darken", "color-burn"],
  ["screen", "lighten", "color-dodge", "add"],
  ["overlay", "soft-light", "hard-light"],
  ["difference", "exclusion", "subtract"],
  ["hue", "saturation", "colour", "luminosity"],
]
