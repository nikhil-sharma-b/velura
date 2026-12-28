import { useSyncExternalStore } from "react"

import type {
  BrushStore,
  LibraryState,
} from "@/features/studio/lib/brush-store"
import { createLocalBrushStore } from "@/features/studio/lib/local-brush-store"
import { createLocalVectorBrushStore } from "@/features/studio/lib/local-vector-brush-store"
import { useKeepSetShape } from "@/features/studio/lib/set-shape"
import type { VectorBrushStore } from "@/features/studio/lib/vector-brush-store"

/**
 * The brushes on an account as the library sees them: read over a network.
 * Kept in this browser underneath, where a test puts what was there before.
 */
export type FakeBrushes = {
  store: BrushStore
  vectorStore: VectorBrushStore
  /** Puts the first read off, or lets it land. */
  setLoaded(loaded: boolean): void
}

const UNREAD = { brushes: [], favourites: [], loaded: false }

export function createFakeBrushes(): FakeBrushes {
  const kept = createLocalBrushStore()
  const keptVector = createLocalVectorBrushStore()
  // The hooks have to be told when a read lands, so what says so is React's too.
  const listeners = new Set<() => void>()
  let loaded = true

  /** What has been read of `state`: all of it, or nothing yet. */
  function useRead<State extends LibraryState<unknown>>(
    kind: "paint" | "vector",
    state: State,
    unread: State
  ) {
    const landed = useSyncExternalStore(
      (listener) => {
        listeners.add(listener)
        return () => void listeners.delete(listener)
      },
      () => loaded
    )
    const read = landed ? state : unread
    useKeepSetShape(kind, read)
    return read
  }

  const unreadPaint = { ...UNREAD, textures: [], lastUsed: null }
  return {
    store: {
      ...kept,
      useBrushLibrary: (documentId) =>
        useRead("paint", kept.useBrushLibrary(documentId), unreadPaint),
    },
    vectorStore: {
      ...keptVector,
      useVectorBrushLibrary: () =>
        useRead("vector", keptVector.useVectorBrushLibrary(), UNREAD),
    },
    setLoaded(next) {
      loaded = next
      for (const listener of listeners) listener()
    },
  }
}
