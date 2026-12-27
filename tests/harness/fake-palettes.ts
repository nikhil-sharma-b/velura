import { ConvexError } from "convex/values"
import { useSyncExternalStore } from "react"

import { createLocalPaletteStore } from "@/features/color/lib/local-palette-store"
import { useKeepShape } from "@/features/color/lib/palette-shape"
import type {
  PaletteState,
  PaletteStore,
  PaletteWrites,
} from "@/features/color/lib/palette-store"

/**
 * The palettes on an account as the picker sees them: read over a network, and
 * changed by requests that can fail. Kept in this browser underneath, where a
 * test puts what was there before.
 */
export type FakePalettes = {
  store: PaletteStore
  /** Puts the first read off, or lets it land. */
  setLoaded(loaded: boolean): void
  /**
   * Fails every change after this: in a rule's own words, or as a lost
   * connection would. Null lets them through again.
   */
  fail(how: { rule: string } | "unreachable" | null): void
  /** Holds each change made after this until it is let go. */
  setHolding(holding: boolean): void
}

const UNREAD: PaletteState = { palettes: [], recent: [], loaded: false }

export function createFakePalettes(): FakePalettes {
  const kept = createLocalPaletteStore()
  // The hook has to be told when a read lands, so what says so is React's too.
  const listeners = new Set<() => void>()
  let loaded = true
  let failing: Parameters<FakePalettes["fail"]>[0] = null
  let held = Promise.resolve()
  let letGo = () => {}

  const answer =
    <Args extends unknown[], Result>(
      change: (...args: Args) => Promise<Result>
    ) =>
    async (...args: Args) => {
      await held
      if (failing === "unreachable") throw new Error("unreachable")
      if (failing) throw new ConvexError(failing.rule)
      return change(...args)
    }
  const writes: PaletteWrites = {
    create: answer(kept.create),
    rename: answer(kept.rename),
    remove: answer(kept.remove),
    addColor: answer(kept.addColor),
    removeColorAt: answer(kept.removeColorAt),
    reorder: answer(kept.reorder),
    recordUsed: kept.recordUsed,
  }
  return {
    store: {
      ...writes,
      usePaletteState() {
        const state = kept.usePaletteState()
        const landed = useSyncExternalStore(
          (listener) => {
            listeners.add(listener)
            return () => void listeners.delete(listener)
          },
          () => loaded
        )
        const read = landed ? state : UNREAD
        useKeepShape(read)
        return read
      },
    },
    setLoaded(next) {
      loaded = next
      for (const listener of listeners) listener()
    },
    fail: (how) => void (failing = how),
    setHolding(holding) {
      letGo()
      if (holding) held = new Promise((resolve) => (letGo = resolve))
    },
  }
}
