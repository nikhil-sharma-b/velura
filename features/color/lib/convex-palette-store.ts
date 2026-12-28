"use client"

import { type ConvexReactClient, useConvex, useQuery } from "convex/react"
import { useMemo } from "react"

import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { sendNow } from "@/lib/send-now"

import { useKeepShape } from "./palette-shape"
import type { PaletteStore, PaletteWrites } from "./palette-store"

/** Changes to the palettes on the account. */
export function createConvexPaletteWrites(
  convex: Pick<ConvexReactClient, "mutation" | "connectionState">
): PaletteWrites {
  const send = sendNow(convex)
  return {
    create: (name, colors) =>
      send(api.palettes.create, { name, colors: [...colors] }),
    rename: (id, name) =>
      send(api.palettes.rename, { paletteId: id as Id<"palettes">, name }),
    remove: (id) =>
      send(api.palettes.remove, { paletteId: id as Id<"palettes"> }),
    addColor: (id, hex) =>
      send(api.palettes.addColor, { paletteId: id as Id<"palettes">, hex }),
    removeColorAt: (id, index, hex) =>
      send(api.palettes.removeColorAt, {
        paletteId: id as Id<"palettes">,
        index,
        hex,
      }),
    reorder: (id, from, to, hex) =>
      send(api.palettes.reorder, {
        paletteId: id as Id<"palettes">,
        from,
        to,
        hex,
      }),
    // Nobody asked for this one, so it may as well wait for the connection.
    recordUsed: (hex) => convex.mutation(api.palettes.recordUsed, { hex }),
  }
}

/**
 * Palettes on the account, which is what makes them follow the artist to
 * another machine (§23). Reads are live queries, so a palette saved in one tab
 * appears in another without either one re-fetching.
 */
export function useConvexPaletteStore(): PaletteStore {
  const convex = useConvex()
  return useMemo<PaletteStore>(
    () => ({
      usePaletteState() {
        // Both hooks run unconditionally, in this order, on every render:
        // `usePaletteState` is a hook and is called as one.
        const palettes = useQuery(api.palettes.list)
        const recent = useQuery(api.palettes.recent)
        const state = useMemo(
          () => ({
            palettes: (palettes ?? []).map((palette) => ({
              id: palette._id,
              name: palette.name,
              colors: palette.colors,
            })),
            recent: recent ?? [],
            loaded: palettes !== undefined && recent !== undefined,
          }),
          [palettes, recent]
        )
        useKeepShape(state)
        return state
      },
      ...createConvexPaletteWrites(convex),
    }),
    [convex]
  )
}
