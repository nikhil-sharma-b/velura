import { getAuthUserId } from "@convex-dev/auth/server"
import { ConvexError, v } from "convex/values"

import { internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"
import {
  internalMutation,
  type MutationCtx,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server"
import { isStorageFull, STORAGE_FULL, tally } from "./lib/storage"

/**
 * What each account keeps (app redesign code 37): the bytes of every distinct
 * tile its documents' rows name, on `users.storageBytes`. `holdings` says how
 * many of those rows name each one.
 *
 * Restore points are not counted. The artist cannot drop one by hand, so it
 * would be room nothing they do could make.
 *
 * Nothing is counted inside the change that causes it. A mutation may make no
 * more than 4096 reads, and a flush of a large painting already makes one per
 * tile: it hands the difference on, to be counted in batches of its own.
 */

/** Two reads apiece, which leaves a batch well inside its own budget. */
const BATCH = 1000

/** A restore point names every tile of its document, and may be 1 MiB. */
const VERSION_BATCH = 4

/** Long enough for a deletion's own `releaseDocument` to have finished. */
const RELEASE_SETTLED_MS = 5 * 60 * 1000

/**
 * Hands the ledger what a change to tile rows did: how many more, or fewer,
 * name each hash. Scheduled as part of that change, so it happens if and only
 * if the change does.
 */
export async function holdTiles(
  ctx: MutationCtx,
  ownerId: Id<"users">,
  changes: ReadonlyMap<string, number>
): Promise<void> {
  const list = [...changes]
    .filter(([, refs]) => refs !== 0)
    .map(([hash, refs]) => ({ hash, refs }))
  for (let from = 0; from < list.length; from += BATCH)
    await ctx.scheduler.runAfter(0, internal.storage.settle, {
      ownerId,
      changes: list.slice(from, from + BATCH),
    })
}

/** Refuses what would be new, once there is no room left. */
export async function requireRoom(
  ctx: MutationCtx,
  ownerId: Id<"users">
): Promise<void> {
  const owner = await ctx.db.get(ownerId)
  if (isStorageFull(owner?.storageBytes ?? 0))
    throw new ConvexError(STORAGE_FULL)
}

/** One batch of `holdTiles`. */
export const settle = internalMutation({
  args: {
    ownerId: v.id("users"),
    changes: v.array(v.object({ hash: v.string(), refs: v.number() })),
  },
  handler: async (ctx, { ownerId, changes }) => {
    let bytes = 0
    for (const { hash, refs } of changes) {
      const held = await ctx.db
        .query("holdings")
        .withIndex("by_owner_hash", (q) =>
          q.eq("ownerId", ownerId).eq("hash", hash)
        )
        .unique()
      const size =
        held?.bytes ??
        (
          await ctx.db
            .query("blobs")
            .withIndex("by_hash", (q) => q.eq("hash", hash))
            .unique()
        )?.size ??
        0
      const before = held?.refs ?? 0
      const after = before + refs
      // Counted once while any row names it, however many do. Batches may
      // land in any order, so a release can come ahead of its hold: the row
      // then waits below zero.
      bytes += size * (Number(after > 0) - Number(before > 0))
      if (held === null)
        await ctx.db.insert("holdings", {
          ownerId,
          hash,
          refs: after,
          bytes: size,
        })
      else if (after === 0) await ctx.db.delete(held._id)
      else await ctx.db.patch(held._id, { refs: after })
    }
    if (bytes === 0) return
    const owner = await ctx.db.get(ownerId)
    if (owner)
      await ctx.db.patch(ownerId, {
        storageBytes: (owner.storageBytes ?? 0) + bytes,
      })
  },
})

/**
 * What the signed-in account keeps. `counted` is false while documents made
 * before there was a count are still to be added to it (`count`).
 */
export const usage = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const user = await ctx.db.get(userId)
    const uncounted = await ctx.db
      .query("documents")
      .withIndex("by_owner_counted", (q) =>
        q.eq("ownerId", userId).eq("counted", undefined)
      )
      .first()
    return { bytes: user?.storageBytes ?? 0, counted: uncounted === null }
  },
})

/** Asked for by the library of an account that is not yet counted. */
export const count = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId !== null)
      await ctx.scheduler.runAfter(0, internal.storage.countAccount, {
        ownerId: userId,
      })
  },
})

/**
 * Counts one document of an account that predates the count, then goes on to
 * the next. A document is marked as it is read, so each is added once however
 * often this is asked for, and from then on its changes are counted as they
 * are made.
 */
export const countAccount = internalMutation({
  args: { ownerId: v.id("users") },
  handler: async (ctx, { ownerId }) => {
    const document = await ctx.db
      .query("documents")
      .withIndex("by_owner_counted", (q) =>
        q.eq("ownerId", ownerId).eq("counted", undefined)
      )
      .first()
    if (document === null) return
    const tiles = await ctx.db
      .query("tiles")
      .withIndex("by_document", (q) => q.eq("documentId", document._id))
      .collect()
    await holdTiles(ctx, ownerId, tally(tiles))
    await ctx.db.patch(document._id, { counted: true })
    await ctx.scheduler.runAfter(0, internal.storage.countAccount, { ownerId })
  },
})

/**
 * Drops what a deleted document leaves behind: its restore points, its tile
 * rows, and with those what they counted for. The blobs are left to orphan
 * collection, as ever, which takes the ones nothing else names.
 */
export const releaseDocument = internalMutation({
  args: {
    documentId: v.id("documents"),
    // Absent for a document that was never counted.
    ownerId: v.optional(v.id("users")),
  },
  handler: async (ctx, { documentId, ownerId }) => {
    const versions = await ctx.db
      .query("versions")
      .withIndex("by_document_created", (q) => q.eq("documentId", documentId))
      .take(VERSION_BATCH)
    for (const version of versions) await ctx.db.delete(version._id)
    const rows = await ctx.db
      .query("tiles")
      .withIndex("by_document", (q) => q.eq("documentId", documentId))
      .take(BATCH)
    for (const row of rows) await ctx.db.delete(row._id)
    if (ownerId) await holdTiles(ctx, ownerId, tally(rows, -1))
    if (versions.length === VERSION_BATCH || rows.length === BATCH)
      await ctx.scheduler.runAfter(0, internal.storage.releaseDocument, {
        documentId,
        ownerId,
      })
  },
})

/**
 * Run by hand, once, with `bunx convex run storage:clearDeleted`: clears the
 * restore points and tile rows of documents deleted before deleting one took
 * them with it (app redesign code 52). Nothing calls it.
 *
 * It reads one row of each document, to find those that are gone, and releases
 * them a few minutes later. One deleted just now may still be having its rows
 * counted off, and taking them first would leave them counted for good.
 */
export const clearDeleted = internalMutation({
  args: {
    table: v.optional(v.union(v.literal("versions"), v.literal("tiles"))),
    after: v.optional(v.id("documents")),
  },
  handler: async (ctx, { table = "versions", after }) => {
    let documentId = after
    // As few as a release reads, as these may be restore points too.
    for (let looked = 0; looked < VERSION_BATCH; looked++) {
      const row = await firstRowPast(ctx, table, documentId)
      if (row === null) {
        if (table === "versions")
          await ctx.scheduler.runAfter(0, internal.storage.clearDeleted, {
            table: "tiles",
          })
        return
      }
      documentId = row.documentId
      if ((await ctx.db.get(documentId)) !== null) continue
      console.log(`Clearing what deleted document ${documentId} left`)
      await ctx.scheduler.runAfter(
        RELEASE_SETTLED_MS,
        internal.storage.releaseDocument,
        { documentId }
      )
    }
    await ctx.scheduler.runAfter(0, internal.storage.clearDeleted, {
      table,
      after: documentId,
    })
  },
})

/** A row of the first document past `after` that has any in the table. */
async function firstRowPast(
  ctx: QueryCtx,
  table: "versions" | "tiles",
  after: Id<"documents"> | undefined
) {
  return table === "versions"
    ? await ctx.db
        .query("versions")
        .withIndex("by_document_created", (q) =>
          after ? q.gt("documentId", after) : q
        )
        .first()
    : await ctx.db
        .query("tiles")
        .withIndex("by_document", (q) =>
          after ? q.gt("documentId", after) : q
        )
        .first()
}
