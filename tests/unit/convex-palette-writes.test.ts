import { describe, expect, test } from "bun:test"

import { createConvexPaletteWrites } from "@/features/color/lib/convex-palette-store"

function client(isWebSocketConnected: boolean) {
  const sent: unknown[] = []
  return {
    sent,
    connectionState: () => ({ isWebSocketConnected }),
    async mutation(_: unknown, args: unknown) {
      sent.push(args)
      return "new-id"
    },
  }
}

const writes = (convex: ReturnType<typeof client>) =>
  createConvexPaletteWrites(
    convex as unknown as Parameters<typeof createConvexPaletteWrites>[0]
  )

/**
 * Convex holds a mutation made without a connection and sends it on
 * reconnecting, which would land a change the artist was told had failed.
 */
describe("palette changes on the account", () => {
  test("are refused without a connection, and nothing is left waiting", async () => {
    const convex = client(false)
    const store = writes(convex)
    for (const change of [
      () => store.create("Dusk", ["#111111"]),
      () => store.rename("dusk", "Dawn"),
      () => store.remove("dusk"),
      () => store.addColor("dusk", "#111111"),
      () => store.removeColorAt("dusk", 0, "#111111"),
      () => store.reorder("dusk", 0, 1, "#111111"),
    ])
      await expect(change()).rejects.toThrow("could not be reached")
    expect(convex.sent).toEqual([])
  })

  test("are sent with one", async () => {
    const convex = client(true)
    expect(await writes(convex).create("Dusk", ["#111111"])).toBe("new-id")
    await writes(convex).addColor("dusk", "#222222")
    expect(convex.sent).toEqual([
      { name: "Dusk", colors: ["#111111"] },
      { paletteId: "dusk", hex: "#222222" },
    ])
  })

  test("a colour painted with still waits for the connection", async () => {
    const convex = client(false)
    await writes(convex).recordUsed("#111111")
    expect(convex.sent).toEqual([{ hex: "#111111" }])
  })
})
