import { workingToHex } from "@/engine/color/oklch"
import { BACKGROUND } from "@/engine/doc/scene"
import { contrast } from "@/features/color/lib/contrast"

/** `ink` in each set of rules (DESIGN.md → Tokens). */
const INK = { light: "#1e1c19", dark: "#ece6da" } as const

/**
 * The rules for what lies on a painting, by its paper and not by the theme:
 * whichever ink stands out more against it. A dark fade over a light painting
 * is a grey frame round it. On an element, `data-paper` puts them in force
 * (app/globals.css).
 */
export function canvasTheme(paper: string): keyof typeof INK {
  return contrast(INK.dark, paper) > contrast(INK.light, paper)
    ? "dark"
    : "light"
}

/** What every document is painted on; its `paper` is a texture, not a colour. */
export const DOCUMENT_PAPER = workingToHex(BACKGROUND)
