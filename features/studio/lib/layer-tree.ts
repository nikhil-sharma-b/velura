import type { LayerSummary } from "@/engine"

export function findSummary(
  nodes: readonly LayerSummary[],
  id: string
): LayerSummary | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.kind === "group") {
      const found = findSummary(node.children, id)
      if (found) return found
    }
  }
}

/**
 * Every layer that is not a group, topmost first, and whether it is hidden:
 * by its own eye or by a group around it.
 */
export function leavesTopFirst(
  nodes: readonly LayerSummary[],
  groupHidden = false
): { layer: Exclude<LayerSummary, { kind: "group" }>; hidden: boolean }[] {
  return [...nodes].reverse().flatMap((node) => {
    const hidden = groupHidden || !node.visible
    return node.kind === "group"
      ? leavesTopFirst(node.children, hidden)
      : [{ layer: node, hidden }]
  })
}

/** A row of the layer sheet: a layer, and where it lies in the tree. */
export type LayerRow = Readonly<{
  layer: LayerSummary
  /** How many groups it is in. */
  depth: number
  parentId: string | null
  /** Its place in its parent, counted from the bottom. */
  index: number
  /** Off the canvas by its own eye, or by that of a group around it. */
  hiddenBy: "self" | "group" | false
}>

/** The rows a list of layers shows, topmost first, without closed groups'. */
export function layerRows(
  nodes: readonly LayerSummary[],
  closed: ReadonlySet<string>,
  around: { id: string | null; depth: number; hidden: boolean } = {
    id: null,
    depth: 0,
    hidden: false,
  }
): LayerRow[] {
  return nodes
    .map((layer, index): LayerRow[] => {
      const hiddenBy = !layer.visible ? "self" : around.hidden && "group"
      return [
        { layer, depth: around.depth, parentId: around.id, index, hiddenBy },
        ...(layer.kind === "group" && !closed.has(layer.id)
          ? layerRows(layer.children, closed, {
              id: layer.id,
              depth: around.depth + 1,
              hidden: !!hiddenBy,
            })
          : []),
      ]
    })
    .reverse()
    .flat()
}

export function leafCount(nodes: readonly LayerSummary[]): number {
  return nodes.reduce(
    (count, node) =>
      count + (node.kind === "group" ? leafCount(node.children) : 1),
    0
  )
}
