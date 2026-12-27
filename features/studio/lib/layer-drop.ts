import type { LayerRow } from "./layer-tree"

/** Every row is this tall, in CSS pixels: `h-13`. */
export const ROW_HEIGHT = 52

/** Where a dragged layer lands, and how the list says so. */
export type LayerDrop = Readonly<{
  /** What `moveLayer` is asked for. */
  parentId: string | null
  index: number
  /** Into this group's row, which lights up. Otherwise a line is drawn. */
  into: string | null
  /** The line's place, counted in rows from the top, and its indent. */
  line: number
  depth: number
}>

/** How much of a group's row, from each end, is beside it and not in it. */
const BESIDE_GROUP = 0.25

/**
 * Where a layer lands when let go of at `y`, in CSS pixels from the top of the
 * list, or null where that would leave it as it is: over itself, over what is
 * in it, or next to where it already lies.
 *
 * The rows run top first, and a layer's index counts from the bottom, so above
 * a row is the index after it.
 */
export function dropAt(
  rows: readonly LayerRow[],
  id: string,
  y: number
): LayerDrop | null {
  const from = rows.findIndex((row) => row.layer.id === id)
  const source = rows[from]
  if (!source) return null
  const at = Math.max(0, Math.floor(y / ROW_HEIGHT))
  const land = (drop: LayerDrop): LayerDrop | null => {
    if (drop.parentId !== source.parentId) return drop
    // The index is the one it has once it has been taken out.
    const index = source.index < drop.index ? drop.index - 1 : drop.index
    return index === source.index ? null : { ...drop, index }
  }

  const target = rows[at]
  // Past the end is under everything, which no row's lower half may say: the
  // last row can be in a group.
  if (!target)
    return land({
      parentId: null,
      index: 0,
      into: null,
      line: rows.length,
      depth: 0,
    })

  let end = from + 1
  while (rows[end] && rows[end].depth > source.depth) end++
  if (at >= from && at < end) return null

  const { layer, depth, index, parentId } = target
  const fraction = y / ROW_HEIGHT - at
  if (layer.kind === "group") {
    const inside = { parentId: layer.id, index: layer.children.length }
    if (fraction > BESIDE_GROUP && fraction < 1 - BESIDE_GROUP)
      return land({ ...inside, into: layer.id, line: at, depth: depth + 1 })
    // Under an open group's row is over the first layer in it.
    if (fraction >= 0.5 && (rows[at + 1]?.depth ?? 0) > depth)
      return land({ ...inside, into: null, line: at + 1, depth: depth + 1 })
  }
  return fraction < 0.5
    ? land({ parentId, index: index + 1, into: null, line: at, depth })
    : land({ parentId, index, into: null, line: at + 1, depth })
}
