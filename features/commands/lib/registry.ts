import { normaliseChord, type Chord } from "./chord"

/**
 * A user-facing action, named once so that every way of reaching it — a key,
 * a button's tooltip, and later the palette — agrees about what it is called
 * and what it is bound to. The context is whatever the owner of the commands
 * can do (dispatch to the engine, flip a panel); the registry never sees it.
 */
export interface Command<Context> {
  id: string
  label: string
  category: string
  /**
   * Why running would do nothing right now, in a few words ("Nothing to
   * redo"), for the palette's row and a button's tooltip; nothing while it
   * would do something. Absent means it always would.
   */
  unavailable?: (context: Context) => string | undefined
  /**
   * `input` is there when a key ran it, `repeat` whether a held key's
   * auto-repeat did; a button or the palette passes none.
   */
  run: (context: Context, input?: { repeat: boolean }) => void
  keybinds?: readonly string[]
  /** Whether a held key's auto-repeat runs it again. Absent means it does. */
  repeat?: boolean
  /**
   * Whether its keys run it whatever `unavailable` says, for a command that
   * finds out for itself that there is nothing to do. The browser never gets
   * such a key: ⌘Y, refused, would open its history.
   */
  ownsKeys?: boolean
  /**
   * Hold-to-use: pressing the chord starts the command and letting go of its
   * key ends it, instead of running it once.
   */
  momentary?: {
    start: (context: Context) => void
    end: (context: Context) => void
  }
}

export interface Registry<Context> {
  get(id: string): Command<Context> | undefined
  list(): readonly Command<Context>[]
  /** A command's chords, normalised; none for a command that has none. */
  keybinds(id: string): readonly Chord[]
  /** The command a chord is bound to, if any. */
  lookup(chord: Chord): Command<Context> | undefined
  /**
   * Every category in the order lists show them: the registry's own order
   * first, then any it does not name, as their commands come.
   */
  categories(): readonly string[]
}

export function createRegistry<Context>(
  commands: readonly Command<Context>[],
  order: readonly string[] = []
): Registry<Context> {
  const byId = new Map<string, Command<Context>>()
  const chords = new Map<string, readonly Chord[]>()
  const byChord = new Map<Chord, Command<Context>>()
  for (const command of commands) {
    if (byId.has(command.id))
      throw new Error(`Command ${command.id} is registered twice.`)
    byId.set(command.id, command)
    const normalised = (command.keybinds ?? []).map(normaliseChord)
    chords.set(command.id, normalised)
    for (const chord of normalised) {
      const owner = byChord.get(chord)
      if (owner)
        throw new Error(
          `${chord} is bound to both ${owner.id} and ${command.id}.`
        )
      byChord.set(chord, command)
    }
  }
  return {
    get: (id) => byId.get(id),
    list: () => commands,
    keybinds: (id) => chords.get(id) ?? [],
    lookup: (chord) => byChord.get(chord),
    categories: () => {
      const present = new Set(commands.map((command) => command.category))
      return [
        ...new Set([
          ...order.filter((category) => present.has(category)),
          ...present,
        ]),
      ]
    },
  }
}
