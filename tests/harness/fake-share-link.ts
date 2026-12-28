import { useMemo, useSyncExternalStore } from "react"
import { ConvexError } from "convex/values"

import type { ShareLink } from "@/features/studio/lib/share-link"

/** The painting's link on the account the harness stands in for. */
export type FakeShareLink = {
  use(): ShareLink
  /** As the library, or another tab, would make a link or end one. */
  set(link: ShareLink["current"]): void
  /** Refuses what is asked after this: a fault, or a reason in words. */
  setFailing(failing: boolean | string): void
  /** Holds each request made after this until it is let go. */
  setHolding(holding: boolean): void
}

export function createFakeShareLink(): FakeShareLink {
  const listeners = new Set<() => void>()
  let current: ShareLink["current"] = null
  let failing: boolean | string = false
  let held = Promise.resolve()
  let letGo = () => {}
  const set = (link: ShareLink["current"]) => {
    current = link
    for (const tell of listeners) tell()
  }
  async function ask(link: ShareLink["current"]) {
    await held
    if (typeof failing === "string") throw new ConvexError(failing)
    if (failing) throw new Error("unreachable")
    set(link)
  }
  return {
    use() {
      const link = useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => current
      )
      return useMemo(
        () => ({
          current: link,
          create: () => ask({ token: "k7Qm2xP9wR", createdAt: Date.now() }),
          revoke: () => ask(null),
        }),
        [link]
      )
    },
    set,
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
