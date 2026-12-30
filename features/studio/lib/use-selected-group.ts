import { useState } from "react"

import type { EngineSnapshot, LayerSummary } from "@/engine"

import { findSummary } from "./layer-tree"

/**
 * The group the layer sheet has in hand (40a), if it has one. A group takes no
 * paint, so this is the sheet's and not the document's: the strokes stay where
 * they were. Whatever moves them to another layer puts the group down.
 */
export function useSelectedGroup({
  activeLayerId,
  layers,
  maskedGroupId,
  paintingMask,
}: Pick<
  EngineSnapshot,
  "activeLayerId" | "layers" | "maskedGroupId" | "paintingMask"
>): {
  group: Extract<LayerSummary, { kind: "group" }> | undefined
  selectGroup(id: string | null): void
} {
  /** What was clicked, and the layer the strokes were going to then. */
  const [picked, setPicked] = useState<{ id: string; active: string } | null>(
    null
  )
  if (picked && picked.active !== activeLayerId) setPicked(null)

  // A group whose mask is being painted is in hand however it got there.
  const id =
    picked?.active === activeLayerId
      ? picked.id
      : paintingMask
        ? maskedGroupId
        : null
  const found = id ? findSummary(layers, id) : undefined

  return {
    group: found?.kind === "group" ? found : undefined,
    selectGroup: (group) =>
      setPicked(group ? { id: group, active: activeLayerId } : null),
  }
}
