import type { Brush } from "@/engine/brush/brush"
import { KRITA_BRUSH_SETS } from "@/engine/brush/krita-presets"
import {
  BUILTIN_BRUSHES,
  FLUID_BRUSH_SET,
  WET_BRUSH_SET,
} from "@/engine/brush/presets"

import { DEFAULT_BRUSH_SET } from "@/convex/lib/brush"
import type { StoredBrush } from "./brush-store"

/**
 * The library as the panel shows it: built-ins and the artist's own on one
 * shelf, in sets (25).
 *
 * Pure functions over plain data, so what the panel renders — and, more to the
 * point, what may be deleted — is decided in a place a unit test can reach.
 * The rule that matters is one line of it: a built-in has no row behind it, so
 * `deletable` is false and every path that would remove one is closed by
 * construction rather than by a check somewhere in a click handler.
 */

/** The set the shipped brushes appear in. Not a stored set: there are no rows. */
export const BUILTIN_SET = "Built-in"

/**
 * The sets shipped as sets, in shelf order: the wet brushes, the fluid ones,
 * then Krita's.
 */
const SHIPPED_SETS = [WET_BRUSH_SET, FLUID_BRUSH_SET, ...KRITA_BRUSH_SETS]

/**
 * Every shipped set's name. None may be taken by a stored set: two shelves
 * with one heading would be indistinguishable, and a brush dropped on one
 * would land in whichever the store took it to mean.
 */
export const BUILTIN_SET_NAMES: readonly string[] = [
  BUILTIN_SET,
  ...SHIPPED_SETS.map((set) => set.name),
]

/** A brush on the shelf: a paint brush unless it says otherwise. */
export type LibraryBrush<Kind = Brush> = Readonly<{
  id: string
  name: string
  set: string
  brush: Kind
  builtin: boolean
  deletable: boolean
}>

export type BrushSet<Kind = Brush> = Readonly<{
  name: string
  brushes: readonly LibraryBrush<Kind>[]
  /** Shipped: nothing may be dropped into it. */
  builtin: boolean
}>

/** What a paint brush and a vector brush both say of themselves. */
type Named = Readonly<{ id: string; name: string }>

function builtinEntry<Kind extends Named>(
  brush: Kind,
  set: string
): LibraryBrush<Kind> {
  return {
    id: brush.id,
    name: brush.name,
    set,
    brush,
    builtin: true,
    deletable: false,
  }
}

/**
 * A saved brush, named by its row.
 *
 * The definition carries a name too — it has to, since a brush is complete on
 * its own and travels in a file — but the row is what the artist renamed, so
 * the row wins and the definition is brought into line rather than left to
 * disagree with the label above it.
 */
function savedEntry<Kind extends Named>(
  stored: StoredBrush<Kind>
): LibraryBrush<Kind> {
  return {
    id: stored.id,
    name: stored.name,
    set: stored.set,
    brush: { ...stored.brush, id: stored.id, name: stored.name },
    builtin: false,
    deletable: true,
  }
}

/** The sets shipped with the app, as they are on the shelf. */
export function shippedSets<Kind extends Named>(
  sets: readonly Readonly<{ name: string; brushes: readonly Kind[] }>[]
): BrushSet<Kind>[] {
  return sets.map(({ name, brushes }) => ({
    name,
    brushes: brushes.map((brush) => builtinEntry(brush, name)),
    builtin: true,
  }))
}

/**
 * The artist's own sets, by name: a set is only a name on its brushes, so any
 * other order would change with the brush that is first in it.
 */
export function ownSets<Kind extends Named>(
  stored: readonly StoredBrush<Kind>[]
): BrushSet<Kind>[] {
  const sets = new Map<string, LibraryBrush<Kind>[]>()
  for (const brush of [...stored].sort((a, b) => a.order - b.order)) {
    const set = sets.get(brush.set) ?? []
    set.push(savedEntry(brush))
    sets.set(brush.set, set)
  }
  return [...sets]
    .map(([name, brushes]) => ({ name, brushes, builtin: false }))
    .sort((a, b) => bySetName(a.name, b.name))
}

export const bySetName = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true })

/**
 * The whole library: the six built-ins, then the wet brushes, then the fluid
 * ones, then the sets ported from Krita, then the artist's own sets.
 */
export function brushShelf(stored: readonly StoredBrush[]): BrushSet[] {
  return [
    ...shippedSets([
      { name: BUILTIN_SET, brushes: BUILTIN_BRUSHES },
      ...SHIPPED_SETS,
    ]),
    ...ownSets(stored),
  ]
}

/**
 * A shelf narrowed to brushes whose name holds the query, ignoring case.
 * Built-ins, ported brushes and the artist's own are searched alike, vector
 * brushes too, and a set with nothing left in it is dropped rather than shown
 * as an empty heading.
 */
export function searchShelf<
  Shelved extends Readonly<{
    brushes: readonly Readonly<{ name: string }>[]
  }>,
>(shelf: readonly Shelved[], query: string): Shelved[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return [...shelf]
  return shelf
    .map((set) => ({
      ...set,
      brushes: set.brushes.filter((entry) =>
        entry.name.toLowerCase().includes(needle)
      ),
    }))
    .filter((set) => set.brushes.length > 0)
}

/** Every brush on the shelf, flat — what a selection is resolved against. */
export function libraryBrushes(stored: readonly StoredBrush[]): LibraryBrush[] {
  return brushShelf(stored).flatMap((set) => [...set.brushes])
}

export function resolveLibraryBrush(
  id: string,
  stored: readonly StoredBrush[]
): LibraryBrush | undefined {
  return libraryBrushes(stored).find((entry) => entry.id === id)
}

/**
 * A name for a copy that says where it came from and does not collide with a
 * name already on the shelf — because two brushes called "Pencil copy" are
 * indistinguishable in the one place the artist has to tell them apart.
 */
export function copyName(name: string, taken: readonly string[]): string {
  // Short enough that the whole of it is still a name a brush may have.
  const base = `${name.slice(0, 90).trimEnd()} copy`
  if (!taken.includes(base)) return base
  for (let suffix = 2; ; suffix++)
    if (!taken.includes(`${base} ${suffix}`)) return `${base} ${suffix}`
}

/**
 * What the brush in the hand is called, and where it is shelved, when it is
 * saved as a new one: beside the brush it came from, or among the artist's own
 * when that is a built-in or is gone.
 */
export function newBrushFrom(
  working: Brush,
  stored: readonly StoredBrush[]
): { name: string; set: string } {
  return {
    name: copyName(
      working.name,
      stored.map((brush) => brush.name)
    ),
    set:
      stored.find((brush) => brush.id === working.id)?.set ?? DEFAULT_BRUSH_SET,
  }
}

/**
 * What saving a duplicate should ask for. A copy of a built-in lands in the
 * artist's own set: the shipped set has no rows in it, and a copy is a row.
 */
export function duplicateOf<Kind>(
  entry: LibraryBrush<Kind>,
  stored: readonly Readonly<{ name: string }>[]
): { name: string; set: string; brush: Kind } {
  return {
    name: copyName(
      entry.name,
      stored.map((brush) => brush.name)
    ),
    set: entry.builtin ? DEFAULT_BRUSH_SET : entry.set,
    // Cloned, so editing the copy can never reach the brush it came from —
    // which for a built-in is a frozen module constant.
    brush: structuredClone(entry.brush),
  }
}
