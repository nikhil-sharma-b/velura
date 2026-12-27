import type { VectorBrush } from "@/engine/brush/vector-brush"

import type { LibraryState, LibraryStore } from "./brush-store"

/**
 * The artist's vector brushes, kept and shelved as their paint brushes are.
 * A vector brush is named by its definition, which `update` may rename.
 */
export type VectorBrushLibrary = LibraryState<VectorBrush>

export type VectorBrushStore = LibraryStore<VectorBrush> &
  Readonly<{
    /** A React hook, as `useBrushLibrary` is. */
    useVectorBrushLibrary(): VectorBrushLibrary
  }>
