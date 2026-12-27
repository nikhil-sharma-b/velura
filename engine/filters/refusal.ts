import type { LayerSummary } from "../index"

/** Why a layer can't take a filter: in a word, in full, and what to do. */
export type FilterRefusal = Readonly<{
  reason: string
  wrong: string
  todo: string
}>

/**
 * What keeps a filter off a layer, or null where nothing does. The layer menu,
 * the command palette and the engine all go by it.
 */
export function filterRefusal(layer: LayerSummary): FilterRefusal | null {
  const { name } = layer
  if (layer.kind === "group")
    return {
      reason: "Group",
      wrong: `${name} is a group`,
      todo: "pick a layer in it",
    }
  if (layer.kind === "vector")
    return {
      reason: "Vector",
      wrong: `${name} is a vector layer`,
      todo: "rasterise to filter",
    }
  if (layer.image)
    return {
      reason: "Image",
      wrong: `${name} is a placed image`,
      todo: "filter a painted layer",
    }
  if (layer.locked)
    return {
      reason: "Locked",
      wrong: `${name} is locked`,
      todo: "unlock to filter",
    }
  if (!layer.visible)
    return {
      reason: "Hidden",
      wrong: `${name} is hidden`,
      todo: "show it to filter",
    }
  if (layer.empty)
    return {
      reason: "Empty",
      wrong: `Nothing on ${name} yet`,
      todo: "paint first",
    }
  return null
}
