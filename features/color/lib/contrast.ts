import { parseHex } from "@/engine/color/hex"

/** WCAG's relative luminance. */
function luminance(hex: string): number {
  const channels = parseHex(hex)
  if (!channels) throw new Error(`Not a colour: ${hex}`)
  const [r, g, b] = channels.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** How far two colours stand apart, from 1 to 21, as WCAG counts it. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

/** The `paper-raised` of each theme (DESIGN.md → Tokens). */
const PAPER = { light: "#fbf9f4", dark: "#24221f" } as const
/**
 * Between what the frames ring and what they leave (5a): in dark #4a4740, at
 * 1.71, and #5b4e6e, at 2.09; in light #f2d5b8, at 1.33, and #f0c48c, at 1.54.
 */
const LOST_UNDER = { light: 1.4, dark: 1.8 } as const

/**
 * The theme whose paper a swatch of this colour would be lost on, and where it
 * takes a ring: the colour itself is paint, and never changes for the theme.
 */
export function lostOn(hex: string): keyof typeof PAPER | undefined {
  if (contrast(hex, PAPER.dark) < LOST_UNDER.dark) return "dark"
  if (contrast(hex, PAPER.light) < LOST_UNDER.light) return "light"
}
