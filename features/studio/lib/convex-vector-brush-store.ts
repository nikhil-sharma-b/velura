"use client"
import { useConvex, useQuery } from "convex/react"
import { useMemo } from "react"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { parseVectorBrush, type VectorBrush } from "@/engine/brush/vector-brush"

import type { StoredBrush } from "./brush-store"
import { useKeepSetShape } from "./set-shape"
import type { VectorBrushStore } from "./vector-brush-store"

export function useConvexVectorBrushStore(): VectorBrushStore {
  const convex = useConvex()
  return useMemo(
    () =>
      ({
        useVectorBrushLibrary() {
          const rows = useQuery(api.vectorBrushes.list)
          const favourites = useQuery(api.brushes.favourites)
          const state = useMemo(
            () => ({
              loaded: rows !== undefined && favourites !== undefined,
              favourites: favourites ?? [],
              brushes: (rows ?? []).flatMap(
                ({
                  _id: id,
                  set,
                  order,
                  definition,
                }): StoredBrush<VectorBrush>[] => {
                  try {
                    const brush = parseVectorBrush({ ...definition, id })
                    return [{ id, name: brush.name, set, order, brush }]
                  } catch {
                    return []
                  }
                }
              ),
            }),
            [rows, favourites]
          )
          useKeepSetShape("vector", state)
          return state
        },
        save: (name, set, brush) =>
          convex.mutation(api.vectorBrushes.save, {
            set,
            definition: { ...brush, name },
          }),
        update: (id, brush) =>
          convex.mutation(api.vectorBrushes.update, {
            brushId: id as Id<"vectorBrushes">,
            definition: brush,
          }),
        rename: (id, name) =>
          convex.mutation(api.vectorBrushes.rename, {
            brushId: id as Id<"vectorBrushes">,
            name,
          }),
        remove: (id) =>
          convex.mutation(api.vectorBrushes.remove, {
            brushId: id as Id<"vectorBrushes">,
          }),
        move: (id, set, index) =>
          convex.mutation(api.vectorBrushes.move, {
            brushId: id as Id<"vectorBrushes">,
            set,
            index,
          }),
        setFavourite: (brushId, favourite) =>
          convex.mutation(api.brushes.setFavourite, { brushId, favourite }),
      }) satisfies VectorBrushStore,
    [convex]
  )
}
