/** What the palette is asked for that is not a command, and where it is. */
const PLACES: readonly { words: readonly string[]; where: string }[] = [
  {
    words: ["colour", "color", "palettes", "swatches", "hue", "hex"],
    where:
      "Colours live in the colour picker: click the current colour at the bottom.",
  },
  {
    words: ["export", "import", "download", "save", "jpeg", "png", "psd"],
    where: "Export and import live behind one button, at the top right.",
  },
  {
    words: ["paper", "board"],
    where: "Paper and board live at the top right, beside Undo.",
  },
]

/** Shorter than this, a word is not enough to say which is meant. */
const TELLING = 3

/**
 * Where to look for something no command matches. Most often it is a brush,
 * which are many and named and not commands, so anything not known is taken for
 * one. `brushKey` is the brush tool's key as this keyboard has it, if any.
 */
export function whereItLives(query: string, brushKey?: string): string {
  const asked = query.toLowerCase().split(/\s+/)
  const place = PLACES.find(({ words }) =>
    asked.some(
      (word) =>
        word.length >= TELLING && words.some((known) => known.startsWith(word))
    )
  )
  if (place) return place.where
  return `Brushes live in the brush library: ${
    brushKey ? `press ${brushKey}` : "take the brush tool"
  }, then pick one.`
}
