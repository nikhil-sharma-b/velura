import { ConvexError, v } from "convex/values"

import { requireOwnDocument } from "./documents"
import { internalQuery, mutation, query } from "./_generated/server"

export const create = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const document = await requireOwnDocument(ctx, documentId)
    if (document.previewVersion === undefined) {
      throw new ConvexError("Sync this document before sharing it.")
    }
    const existing = await ctx.db
      .query("shareLinks")
      .withIndex("by_document", (q) => q.eq("documentId", documentId))
      .unique()
    if (existing !== null) return { token: existing.token }

    const token = crypto.randomUUID()
    await ctx.db.insert("shareLinks", {
      documentId,
      token,
      createdAt: Date.now(),
    })
    return { token }
  },
})

export const revoke = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    await requireOwnDocument(ctx, documentId)
    const link = await ctx.db
      .query("shareLinks")
      .withIndex("by_document", (q) => q.eq("documentId", documentId))
      .unique()
    if (link !== null) await ctx.db.delete(link._id)
  },
})

/** The link the artist's own document is shared by, or null with none. */
export const forDocument = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const document = await requireOwnDocument(ctx, documentId)
    const link = await ctx.db
      .query("shareLinks")
      .withIndex("by_document", (q) => q.eq("documentId", documentId))
      .unique()
    return (
      link && {
        token: link.token,
        createdAt: link.createdAt,
        // It has no larger picture yet, so the studio that has it open sends one.
        needsPicture: document.sharedPictureKey === undefined,
      }
    )
  },
})

/** Whether the caller's own document is shared, for the upload a flush asks. */
export const isShared = internalQuery({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    await requireOwnDocument(ctx, documentId)
    const link = await ctx.db
      .query("shareLinks")
      .withIndex("by_document", (q) => q.eq("documentId", documentId))
      .unique()
    return link !== null
  },
})

export const publicView = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const link = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique()
    if (link === null) return null
    const document = await ctx.db.get(link.documentId)
    if (document === null) return null

    if (document.previewVersion === undefined) return null
    // What the wall label says, and the size the page holds for the painting
    // while its preview is on the way. The preview has the same shape.
    return {
      previewVersion: document.previewVersion,
      name: document.name,
      width: document.width,
      height: document.height,
    }
  },
})

export const resolveDocumentId = internalQuery({
  args: { token: v.string(), card: v.optional(v.boolean()) },
  handler: async (ctx, { token, card }) => {
    const link = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique()
    if (link === null) return null
    const document = await ctx.db.get(link.documentId)
    return document === null
      ? null
      : {
          documentId: link.documentId,
          // A link's card elsewhere keeps to the small preview: several sites
          // show none for a picture of a few megabytes.
          key: card
            ? document.previewObjectKey
            : (document.sharedPictureKey ?? document.previewObjectKey),
        }
  },
})
