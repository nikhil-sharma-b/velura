import { isFieldKey, type Chord } from "./chord"
import type { Command, Registry } from "./registry"

/** How many commands the palette remembers having run. */
const RECENT_LIMIT = 5

/**
 * How well a query abbreviates a label, or nothing when it does not. Each
 * word of the query must appear, letters in order, after the word before it,
 * so "clr lay" finds "Clear layer". Letters that start a word or follow the
 * previous match score up, and letters skipped to reach a match score down,
 * so a prefix beats the same letters scattered through a longer label.
 */
export function fuzzyScore(query: string, label: string): number | undefined {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const text = label.toLowerCase()
  let score = 0
  let at = 0
  for (const word of words) {
    let previous = -2
    for (const letter of word) {
      const found = text.indexOf(letter, at)
      if (found < 0) return
      const startsWord = found === 0 || /[^a-z0-9]/.test(text[found - 1])
      if (startsWord) score += 3
      else if (found === previous + 1) score += 2
      score -= found - at
      previous = found
      at = found + 1
    }
  }
  return score
}

/**
 * Where a text answers a query word for word: each word of the query starts a
 * word of the text, in order. Gives where the first of them stands, or nothing
 * when one of them is not there.
 */
function wordsStart(query: string, text: string): number | undefined {
  const lower = text.toLowerCase()
  let first: number | undefined
  let at = 0
  for (const word of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    let found = lower.indexOf(word, at)
    while (found > 0 && /[a-z0-9]/.test(lower[found - 1]))
      found = lower.indexOf(word, found + 1)
    if (found < 0) return
    first ??= found
    at = found + word.length
  }
  return first
}

export interface PaletteEntry<Context> {
  command: Command<Context>
  keybinds: readonly Chord[]
  /** Why it can't run right now; nothing when it can. */
  unavailable?: string
}

/**
 * The palette's rows for a query. With nothing typed, the commands run last,
 * the latest first. Otherwise what matches by its label, best first, then what
 * matches by its category: words the query starts, or, when it starts none
 * anywhere, labels it abbreviates ("clr lay"). An abbreviation finds much that
 * was not meant, so it waits until nothing was: "undo" with nothing to undo
 * must not offer Enter some other command.
 *
 * What can't run comes after everything that can, so the rows to pick from are
 * the first ones.
 */
export function paletteEntries<Context>(
  registry: Registry<Context>,
  context: Context,
  query: string,
  recent: readonly string[],
  hidden: readonly string[] = []
): PaletteEntry<Context>[] {
  const commands = registry
    .list()
    .filter((command) => !hidden.includes(command.id))
  const entries = (
    query.trim()
      ? search(commands, query, recent)
      : recent.flatMap((id) => commands.find((it) => it.id === id) ?? [])
  ).map((command) => ({
    command,
    keybinds: registry.keybinds(command.id),
    unavailable: command.unavailable?.(context),
  }))
  return [
    ...entries.filter((entry) => !entry.unavailable),
    ...entries.filter((entry) => entry.unavailable),
  ]
}

/**
 * How many of the rows can't run, and what they need where it is the same
 * thing for all of them ("4 need a selection"). Nothing when all of them can.
 */
export function refusedCount(
  entries: readonly Pick<PaletteEntry<never>, "unavailable">[]
): string | undefined {
  const reasons = entries.flatMap(({ unavailable }) => unavailable ?? [])
  if (!reasons.length) return
  const count = reasons.length
  const [need] = reasons
  if (need.startsWith("Needs ") && reasons.every((reason) => reason === need))
    return `${count} ${count === 1 ? "needs" : "need"}${need.slice(5)}`
  return `${count} not available right now`
}

/** The commands a query matches, best first; `recent` settles a tie. */
function search<Context>(
  commands: readonly Command<Context>[],
  query: string,
  recent: readonly string[]
): Command<Context>[] {
  const recency = (command: Command<Context>) => {
    const index = recent.indexOf(command.id)
    return index < 0 ? recent.length : index
  }
  // Sorting is stable, so a tie `recent` leaves keeps the order given.
  const ranked = (
    from: readonly Command<Context>[],
    score: (command: Command<Context>) => number | undefined
  ) =>
    from
      .flatMap((command) => {
        const at = score(command)
        return at === undefined ? [] : [{ command, at }]
      })
      .sort((a, b) => a.at - b.at || recency(a.command) - recency(b.command))
      .map(({ command }) => command)

  // Of two labels a query starts, the shorter is nearer to what was typed.
  const shortest = commands.toSorted((a, b) => a.label.length - b.label.length)
  const byLabel = ranked(shortest, ({ label }) => wordsStart(query, label))
  const byCategory = ranked(commands, ({ label, category }) =>
    wordsStart(query, `${label} ${category}`) === undefined ? undefined : 0
  ).filter((command) => !byLabel.includes(command))
  if (byLabel.length || byCategory.length) return [...byLabel, ...byCategory]
  return ranked(commands, ({ label }) => {
    const score = fuzzyScore(query, label)
    return score === undefined ? undefined : -score
  })
}

/** The recent list after running a command: it first, the oldest let go. */
export function rememberRecent(
  recent: readonly string[],
  id: string
): string[] {
  return [id, ...recent.filter((other) => other !== id)].slice(0, RECENT_LIMIT)
}

/**
 * Whether a key pressed in the palette's search field closes it: it is the
 * toggle's chord, and not one the field needs for itself. A toggle rebound to
 * a plain letter (or a shifted one, which is its capital) is a letter there
 * like any other, so a search can hold it; one with Cmd, Ctrl or Alt, or a
 * key that a field has no use for, still closes. Escape is the dialog's own
 * and always does.
 */
export function closesPalette<Context>(
  registry: Registry<Context>,
  chord: Chord,
  toggleId: string
): boolean {
  return registry.lookup(chord)?.id === toggleId && !isFieldKey(chord)
}
