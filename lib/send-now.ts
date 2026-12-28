import type { ConvexReactClient } from "convex/react"

/**
 * Sends a change to the account, or refuses it. Convex holds one made without
 * a connection and sends it on reconnecting, with nothing said until then:
 * here the artist hears of it at once, and trying again cannot do it twice.
 */
export function sendNow(
  convex: Pick<ConvexReactClient, "mutation" | "connectionState">
): ConvexReactClient["mutation"] {
  return async (...change) => {
    // The browser hears of a lost network well before the socket gives up.
    if (
      navigator.onLine === false ||
      !convex.connectionState().isWebSocketConnected
    )
      throw new Error("The account could not be reached.")
    return convex.mutation(...change)
  }
}
