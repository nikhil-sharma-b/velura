import {
  clampChromaToSrgb,
  hexToWorking,
  maxSrgbChroma,
  type Oklch,
  oklchToWorking,
  workingToHex,
  workingToOklch,
} from "@/engine/color/oklch"

/**
 * How the artist holds a colour while choosing it: lightness and hue as OKLCH
 * gives them, and saturation as a *fraction* of the chroma this lightness and
 * hue can actually hold. The fraction is what is kept in state rather than the
 * chroma itself, so dragging lightness or hue keeps a colour as saturated as
 * it was instead of quietly desaturating it against a ceiling that moved.
 */
export type Choice = Readonly<{
  lightness: number
  saturation: number
  hue: number
}>

function toOklch({ lightness, saturation, hue }: Choice): Oklch {
  return { lightness, chroma: saturation * maxSrgbChroma(lightness, hue), hue }
}

function toChoice(color: Oklch): Choice {
  const ceiling = maxSrgbChroma(color.lightness, color.hue)
  return {
    lightness: color.lightness,
    saturation: ceiling > 0 ? Math.min(1, color.chroma / ceiling) : 0,
    hue: color.hue,
  }
}

export function choiceFromHex(hex: string): Choice {
  return toChoice(clampChromaToSrgb(workingToOklch(hexToWorking(hex))))
}

export function hexFor(choice: Choice): string {
  return workingToHex(oklchToWorking(toOklch(choice)))
}
