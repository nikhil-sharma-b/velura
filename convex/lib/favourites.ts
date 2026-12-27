import { ConvexError } from "convex/values"

import type { Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"

/**
 * The brushes an artist has starred, raster and vector in one list.
 *
 * By id and not by a flag on the brush, because most of what is starred
 * ships with the app and has no row to put a flag on. The ids of the two
 * kinds never meet: a shipped brush's says which kind it is, and a saved
 * one's is its row's.
 */

/** Every brush of both libraries would fit. A list longer is not one of brushes. */
const MAX_FAVOURITES = 1500
/** As long as a brush definition's own id may be. */
const MAX_ID_LENGTH = 200

/** An artist's starred brushes, the first starred first. */
export async function listFavourites(
  ctx: QueryCtx,
  ownerId: Id<"users">
): Promise<string[]> {
  const rows = await ctx.db
    .query("brushFavourites")
    .withIndex("by_owner_brush", (q) => q.eq("ownerId", ownerId))
    .collect()
  return rows
    .sort((a, b) => a._creationTime - b._creationTime)
    .map((row) => row.brushId)
}

/** Stars a brush or takes its star away; asked twice, it does it once. */
export async function setFavourite(
  ctx: MutationCtx,
  ownerId: Id<"users">,
  brushId: string,
  favourite: boolean
) {
  const row = await ctx.db
    .query("brushFavourites")
    .withIndex("by_owner_brush", (q) =>
      q.eq("ownerId", ownerId).eq("brushId", brushId)
    )
    .unique()
  if (!favourite) {
    if (row) await ctx.db.delete(row._id)
    return
  }
  if (row) return
  if (!brushId || brushId.length > MAX_ID_LENGTH)
    throw new ConvexError("A brush id is needed.")
  if ((await listFavourites(ctx, ownerId)).length >= MAX_FAVOURITES)
    throw new ConvexError(
      `A library holds at most ${MAX_FAVOURITES} favourites.`
    )
  await ctx.db.insert("brushFavourites", { ownerId, brushId })
}
