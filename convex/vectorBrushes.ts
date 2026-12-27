import { getAuthUserId } from "@convex-dev/auth/server"
import { ConvexError, v } from "convex/values"
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server"
import type { Doc, Id } from "./_generated/dataModel"
import { parseVectorBrush } from "../engine/brush/vector-brush"
import {
  DEFAULT_BRUSH_SET,
  nextOrderIn,
  normaliseSetName,
  reorderBrushes,
} from "./lib/brush"
import { setFavourite } from "./lib/favourites"

async function own(ctx: MutationCtx, id: Id<"vectorBrushes">) {
  const userId = await getAuthUserId(ctx)
  const row = await ctx.db.get(id)
  if (!userId || !row || row.ownerId !== userId)
    throw new ConvexError("That vector brush does not exist.")
  return row
}
const ownRows = (ctx: QueryCtx, ownerId: Id<"users">) =>
  ctx.db
    .query("vectorBrushes")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .collect()
/**
 * Where a row is shelved. One from before vector brushes had sets says
 * nothing, which is the default set, ahead of what has been saved since.
 */
const placed = (row: Doc<"vectorBrushes">) => ({
  id: row._id,
  set: row.set ?? DEFAULT_BRUSH_SET,
  order: row.order ?? 0,
})
export const list = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await getAuthUserId(ctx)
    if (!ownerId) return []
    const rows = await ownRows(ctx, ownerId)
    return rows
      .map((row) => {
        const { set, order } = placed(row)
        return { ...row, set, order }
      })
      .sort((a, b) => a.order - b.order)
  },
})
export const save = mutation({
  args: { set: v.optional(v.string()), definition: v.any() },
  handler: async (ctx, { set, definition }) => {
    const ownerId = await getAuthUserId(ctx)
    if (!ownerId) throw new ConvexError("Sign in to keep your vector brushes.")
    const brush = parseVectorBrush(definition)
    const rows = await ownRows(ctx, ownerId)
    if (rows.length >= 500)
      throw new ConvexError("A library holds at most 500 vector brushes.")
    const shelf = normaliseSetName(set ?? "")
    return await ctx.db.insert("vectorBrushes", {
      ownerId,
      definition: brush,
      set: shelf,
      order: nextOrderIn(rows.map(placed), shelf),
      updatedAt: Date.now(),
    })
  },
})
export const update = mutation({
  args: { brushId: v.id("vectorBrushes"), definition: v.any() },
  handler: async (ctx, { brushId, definition }) => {
    await own(ctx, brushId)
    await ctx.db.patch(brushId, {
      definition: parseVectorBrush({ ...definition, id: brushId }),
      updatedAt: Date.now(),
    })
  },
})
export const rename = mutation({
  args: { brushId: v.id("vectorBrushes"), name: v.string() },
  handler: async (ctx, { brushId, name }) => {
    const row = await own(ctx, brushId)
    await ctx.db.patch(brushId, {
      definition: parseVectorBrush({ ...row.definition, id: brushId, name }),
      updatedAt: Date.now(),
    })
  },
})
export const remove = mutation({
  args: { brushId: v.id("vectorBrushes") },
  handler: async (ctx, { brushId }) => {
    const row = await own(ctx, brushId)
    await ctx.db.delete(brushId)
    await setFavourite(ctx, row.ownerId, brushId, false)
  },
})
export const move = mutation({
  args: { brushId: v.id("vectorBrushes"), set: v.string(), index: v.number() },
  handler: async (ctx, { brushId, set, index }) => {
    const { ownerId } = await own(ctx, brushId)
    const rows = await ownRows(ctx, ownerId)
    const updatedAt = Date.now()
    for (const change of reorderBrushes(rows.map(placed), brushId, set, index))
      await ctx.db.patch(change.id as Id<"vectorBrushes">, {
        set: change.set,
        order: change.order,
        updatedAt,
      })
  },
})
