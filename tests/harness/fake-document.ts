import { useSyncExternalStore } from "react"

import { normaliseDocumentName } from "@/convex/lib/documents"

/** The document's row on an account: its name, and the request to change it. */
export type FakeDocument = {
  useName(): string
  rename(name: string): Promise<void>
  /** Fails every rename after this, as a lost connection would. */
  setFailing(failing: boolean): void
  /** Holds each rename made after this until it is let go. */
  setHolding(holding: boolean): void
}

export function createFakeDocument(name: string): FakeDocument {
  const listeners = new Set<() => void>()
  let failing = false
  let held = Promise.resolve()
  let letGo = () => {}
  return {
    useName: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => name
      ),
    async rename(next) {
      await held
      if (failing) throw new Error("unreachable")
      name = normaliseDocumentName(next)
      for (const tell of listeners) tell()
    },
    setFailing(next) {
      failing = next
    },
    setHolding(holding) {
      letGo()
      held = holding
        ? new Promise((resolve) => {
            letGo = resolve
          })
        : Promise.resolve()
    },
  }
}
