"use node"

import { v } from "convex/values"

import {
  copyPreview as copyPreviewObject,
  newPreviewKey,
  presignAssetGet,
  presignAssetPut,
  presignPreviewGet,
  presignPreviewPut,
  previewKey,
  presignTileGet,
  presignTilePut,
} from "./lib/r2"
import { action, internalAction } from "./_generated/server"
import { api } from "./_generated/api"
import { internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"

/**
 * One batch mint per flush: every missing hash gets a presigned PUT in a
 * single round trip, rather than one Convex call per tile (D16). Ownership
 * is checked via the same query the client would use to open the document,
 * so a presigned URL never issues for a document the caller cannot see.
 */
export const presignUploads = action({
  args: { documentId: v.id("documents"), hashes: v.array(v.string()) },
  handler: async (ctx, { documentId, hashes }) => {
    await ctx.runQuery(api.documents.get, { documentId })
    return await Promise.all(
      hashes.map(async (hash) => ({ hash, url: await presignTilePut(hash) }))
    )
  },
})

/** Same batching for reads: one action call mints every GET a load needs. */
export const presignDownloads = action({
  args: { documentId: v.id("documents"), hashes: v.array(v.string()) },
  handler: async (ctx, { documentId, hashes }) => {
    await ctx.runQuery(api.documents.get, { documentId })
    return await Promise.all(
      hashes.map(async (hash) => ({ hash, url: await presignTileGet(hash) }))
    )
  },
})

/**
 * The same batch mint for the originals placed images keep (06). Separate
 * from the tile mint because the objects live under their own prefix and are
 * whole encoded files, not tiles — everything else about them, the dedup
 * ledger included, is the tile story unchanged.
 */
export const presignAssetUploads = action({
  args: { documentId: v.id("documents"), ids: v.array(v.string()) },
  handler: async (ctx, { documentId, ids }) => {
    await ctx.runQuery(api.documents.get, { documentId })
    return await Promise.all(
      ids.map(async (id) => ({ id, url: await presignAssetPut(id) }))
    )
  },
})

export const presignAssetDownloads = action({
  args: { documentId: v.id("documents"), ids: v.array(v.string()) },
  handler: async (ctx, { documentId, ids }) => {
    await ctx.runQuery(api.documents.get, { documentId })
    return await Promise.all(
      ids.map(async (id) => ({ id, url: await presignAssetGet(id) }))
    )
  },
})

export const presignPreviewUpload = action({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    await ctx.runQuery(api.documents.get, { documentId })
    return await presignPreviewPut(previewKey(documentId))
  },
})

async function newPreviewUpload() {
  const key = newPreviewKey()
  return { key, url: await presignPreviewPut(key) }
}

/**
 * New clients upload to a unique object and publish its key after the PUT. A
 * shared document is given a second one, for its larger picture.
 */
export const presignImmutablePreviewUpload = action({
  args: { documentId: v.id("documents") },
  handler: async (
    ctx,
    { documentId }
  ): Promise<{
    key: string
    url: string
    shared?: { key: string; url: string }
  }> => {
    const isShared: boolean = await ctx.runQuery(internal.shareLinks.isShared, {
      documentId,
    })
    return {
      ...(await newPreviewUpload()),
      ...(isShared ? { shared: await newPreviewUpload() } : {}),
    }
  },
})

/** Where the larger picture goes when it is sent alone, or null with no link. */
export const presignSharedPictureUpload = action({
  args: { documentId: v.id("documents") },
  handler: async (
    ctx,
    { documentId }
  ): Promise<{ key: string; url: string } | null> => {
    const isShared: boolean = await ctx.runQuery(internal.shareLinks.isShared, {
      documentId,
    })
    return isShared ? await newPreviewUpload() : null
  },
})

export const presignPreviewDownload = action({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }): Promise<string> => {
    const document = await ctx.runQuery(api.documents.get, { documentId })
    return await presignPreviewGet(
      document.previewObjectKey ?? previewKey(documentId)
    )
  },
})

/**
 * The share token is checked on every image request. The returned capability
 * names only the flattened preview object; no tile or structure URL is ever
 * minted for a public visitor.
 */
export const presignSharedPreviewDownload = action({
  args: { token: v.string(), card: v.optional(v.boolean()) },
  handler: async (ctx, { token, card }): Promise<string | null> => {
    const preview: { documentId: Id<"documents">; key?: string } | null =
      await ctx.runQuery(internal.shareLinks.resolveDocumentId, { token, card })
    if (preview === null) return null
    return await presignPreviewGet(
      preview.key ?? previewKey(preview.documentId)
    )
  },
})

/**
 * Gives a duplicate its source's preview (see `documents.duplicate`), then
 * makes it visible to the library the way a flush's own preview is.
 */
export const copyPreview = internalAction({
  args: {
    from: v.id("documents"),
    to: v.id("documents"),
    sourceVersion: v.number(),
    sourceUpdatedAt: v.number(),
  },
  handler: async (ctx, { from, to, sourceVersion, sourceUpdatedAt }) => {
    const key = newPreviewKey()
    await copyPreviewObject(previewKey(from), key)
    await ctx.runMutation(internal.tiles.commitCopiedPreview, {
      from,
      documentId: to,
      sourceVersion,
      sourceUpdatedAt,
      key,
    })
  },
})
