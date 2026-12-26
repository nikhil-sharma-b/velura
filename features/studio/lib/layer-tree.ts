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

export function leafCount(nodes: readonly LayerSummary[]): number {
  return nodes.reduce(
    (count, node) =>
      count + (node.kind === "group" ? leafCount(node.children) : 1),
    0
  )
}
