import { normaliseSetName } from "@/convex/lib/brush"

import { IMPORT_SET } from "./brush-import"
import {
  BUILTIN_SET,
  type BrushSet,
  bySetName,
  type LibraryBrush,
} from "./brush-shelf"

/**
 * The sets the library lists beside its cards, the same for paint brushes and
 * vector brushes: what is starred, what ships, then the artist's own.
 *
 * The shelf has a set for each group of shipped brushes. Here they are one,
 * so the artist's sets are not under a dozen that never change.
 */

const FAVOURITES_SET = "Favourites"

export type LibrarySet<Kind> = Readonly<{
  /** Tells an artist's set from one of ours with the same name. */
  key: string
  name: string
  /** The artist's, so brushes can be moved into it. */
  own: boolean
  /** Its brushes in order, the first group's name left out as it is the set's. */
  groups: readonly Readonly<{
    name: string | null
    brushes: readonly LibraryBrush<Kind>[]
  }>[]
  count: number
}>

export const FAVOURITES_KEY = "favourites"
export const BUILTIN_KEY = "built-in"
const OWN = "own:"
export const ownSetKey = (name: string) => `${OWN}${name}`
/** The name in the key of an artist's set; one of ours has none. */
export const ownSetName = (key: string) =>
  key.startsWith(OWN) ? key.slice(OWN.length) : null

/**
 * `kept` names sets to list though they may hold nothing. A set is a name on
 * its brushes, so an empty one is only ever in the hands of whoever asks: one
 * just made, or the one being looked at as its last brush leaves it.
 */
export function librarySets<Kind>(
  shelf: readonly BrushSet<Kind>[],
  favourites: readonly string[],
  kept: readonly string[] = []
): LibrarySet<Kind>[] {
  const shipped = shelf.filter(({ builtin }) => builtin)
  const own = new Map<string, readonly LibraryBrush<Kind>[]>(
    kept.map((name) => [name, []])
  )
  for (const { name, brushes, builtin } of shelf)
    if (!builtin) own.set(name, brushes)

  const byId = new Map(
    shelf.flatMap(({ brushes }) => brushes).map((brush) => [brush.id, brush])
  )
  const starred = favourites.flatMap((id) => byId.get(id) ?? [])
  const importedFirst = (name: string) => (name === IMPORT_SET ? 0 : 1)

  return [
    {
      key: FAVOURITES_KEY,
      name: FAVOURITES_SET,
      own: false,
      groups: [{ name: null, brushes: starred }],
      count: starred.length,
    },
    {
      key: BUILTIN_KEY,
      name: BUILTIN_SET,
      own: false,
      groups: shipped.map(({ name, brushes }, at) => ({
        name: at === 0 ? null : name,
        brushes,
      })),
      count: shipped.reduce((sum, { brushes }) => sum + brushes.length, 0),
    },
    ...[...own]
      .sort(
        ([a], [b]) => importedFirst(a) - importedFirst(b) || bySetName(a, b)
      )
      .map(([name, brushes]) => ({
        key: ownSetKey(name),
        name,
        own: true,
        groups: [{ name: null, brushes }],
        count: brushes.length,
      })),
  ]
}

/** The set a brush is kept in: Built-in for one since deleted, or never saved. */
export function setHolding<Kind>(
  sets: readonly LibrarySet<Kind>[],
  id: string
): LibrarySet<Kind> {
  const kept = sets.filter(({ key }) => key !== FAVOURITES_KEY)
  return (
    kept.find(({ groups }) =>
      groups.some(({ brushes }) => brushes.some((brush) => brush.id === id))
    ) ?? kept[0]
  )
}

/** Where a brush in the set named `from` could go. */
export function moveTargets<Kind>(
  sets: readonly LibrarySet<Kind>[],
  from: string
): LibrarySet<Kind>[] {
  return sets.filter(({ own, name }) => own && name !== from)
}

/** Whether a name is one the library has for brushes that ship with it. */
export function isShippedSetName(
  shelf: readonly Readonly<{ name: string; builtin: boolean }>[],
  name: string
): boolean {
  if (!name.trim()) return false
  const wanted = normaliseSetName(name).toLowerCase()
  return [
    FAVOURITES_SET,
    BUILTIN_SET,
    ...shelf.filter(({ builtin }) => builtin).map((set) => set.name),
  ].some((taken) => taken.toLowerCase() === wanted)
}
