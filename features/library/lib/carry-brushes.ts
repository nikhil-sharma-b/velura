import type { ConvexReactClient } from "convex/react"

import { api } from "@/convex/_generated/api"
import {
  migrateLocalBrushes,
  migrateLocalVectorBrushes,
  type BrushMigrationResult,
} from "@/features/studio/lib/brush-migration"
import { createLocalBrushes } from "@/features/studio/lib/local-brush-store"
import { createLocalVectorBrushes } from "@/features/studio/lib/local-vector-brush-store"
import { textureFromRow } from "@/features/studio/lib/texture-row"

/**
 * One move at a time in this browser. The library may be left and opened
 * again, or opened in a second tab, while the first move is still going: the
 * next one waits, and then reads what is left rather than what there was.
 */
async function alone<T>(move: () => Promise<T>): Promise<T> {
  if (typeof navigator === "undefined" || !navigator.locks) return await move()
  return await navigator.locks.request("velura:carry-brushes", move)
}

/**
 * Moves the brushes made in this browser, raster and vector, to the account
 * that `convex` is signed in to, and counts both kinds together.
 */
export function carryBrushes(
  convex: Pick<ConvexReactClient, "mutation" | "query">,
  storage: Pick<Storage, "getItem" | "setItem">
): Promise<BrushMigrationResult> {
  const setFavourite = (brushId: string, favourite: boolean) =>
    convex.mutation(api.brushes.setFavourite, { brushId, favourite })

  return alone(async () => {
    const raster = await migrateLocalBrushes({
      local: createLocalBrushes(storage),
      remote: {
        save: (name, set, definition) =>
          convex.mutation(api.brushes.save, { name, set, definition }),
        textures: async () =>
          (await convex.query(api.brushes.listTextures, {})).map(
            textureFromRow
          ),
        saveTexture: (name, texture) =>
          convex.mutation(api.brushes.saveTexture, {
            name,
            width: texture.width,
            height: texture.height,
            ...(texture.frameCount === undefined
              ? {}
              : { frameCount: texture.frameCount }),
            data: texture.data.slice().buffer as ArrayBuffer,
          }),
        setFavourite,
      },
    })
    const vector = await migrateLocalVectorBrushes({
      local: createLocalVectorBrushes(storage),
      remote: {
        save: (name, set, brush) =>
          convex.mutation(api.vectorBrushes.save, {
            set,
            definition: { ...brush, name },
          }),
        setFavourite,
      },
    })
    return {
      migrated: raster.migrated + vector.migrated,
      remaining: raster.remaining + vector.remaining,
    }
  })
}
