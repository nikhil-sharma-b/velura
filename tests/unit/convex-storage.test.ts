import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test"
import { convexTest } from "convex-test"

import { api, internal } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { STORAGE_FULL, STORAGE_LIMIT_BYTES } from "@/convex/lib/storage"
import schema from "@/convex/schema"

// See tests/unit/convex-documents.test.ts for why the module map is explicit.
const modules = {
  "./_generated/api.js": () => import("@/convex/_generated/api"),
  "./_generated/server.js": () => import("@/convex/_generated/server"),
  "./auth.ts": () => import("@/convex/auth"),
  "./documents.ts": () => import("@/convex/documents"),
  "./storage.ts": () => import("@/convex/storage"),
  "./tiles.ts": () => import("@/convex/tiles"),
  "./http.ts": () => import("@/convex/http"),
}

// Counting is scheduled behind each change, so the clock is the test's.
beforeEach(() => void jest.useFakeTimers())
afterEach(() => void jest.useRealTimers())

async function setup() {
  const t = convexTest(schema, modules)
  const artist = await account(t, "artist@example.com")
  return { t, ...artist }
}

async function account(t: ReturnType<typeof convexTest>, email: string) {
  const userId = await t.run(
    async (ctx) => await ctx.db.insert("users", { email })
  )
  const artist = t.withIdentity({ subject: userId })
  /** What the account keeps, once everything behind it has run. */
  const used = async () => {
    await t.finishAllScheduledFunctions(() => jest.runAllTimers())
    return (await artist.query(api.storage.usage, {}))!.bytes
  }
  const create = () =>
    artist.mutation(api.documents.create, { width: 512, height: 512 })
  /** One tile per hash, side by side, each `100` bytes a letter of its name. */
  const paint = (
    documentId: Id<"documents">,
    hashes: string[],
    removed: number[] = []
  ) =>
    artist.mutation(api.tiles.commitFlush, {
      documentId,
      tiles: hashes.map((hash, x) => ({ surfaceId: "layer-1", x, y: 0, hash })),
      removed: removed.map((x) => ({ surfaceId: "layer-1", x, y: 0 })),
      uploaded: [...new Set(hashes)].map((hash) => ({
        hash,
        size: 100 * hash.length,
      })),
      structure: { layers: [], activeLayerId: "", paintingMask: false },
      metrics: { putCount: 0, mutationCount: 1 },
    })
  return { userId, artist, used, create, paint }
}

describe("counting", () => {
  test("a tile counts once, however many slots and documents name it", async () => {
    const { used, create, paint } = await setup()
    await paint(await create(), ["a", "a", "bb"])
    await paint(await create(), ["a", "ccc"])
    expect(await used()).toBe(600)
  })

  test("a flush of the same tiles again adds nothing", async () => {
    const { used, create, paint } = await setup()
    const documentId = await create()
    await paint(documentId, ["a", "bb"])
    await paint(documentId, ["a", "bb"])
    expect(await used()).toBe(300)
  })

  test("painted over or erased, a tile stops counting with its last slot", async () => {
    const { used, create, paint } = await setup()
    const documentId = await create()
    await paint(documentId, ["a", "a", "bb"])
    await paint(documentId, ["ccc", "a", "bb"])
    expect(await used()).toBe(600)
    await paint(documentId, ["ccc"], [1, 2])
    expect(await used()).toBe(300)
  })

  test("each account counts a tile they share", async () => {
    const { t, used, create, paint } = await setup()
    const other = await account(t, "other@example.com")
    await paint(await create(), ["a"])
    await other.paint(await other.create(), ["a"])
    expect(await used()).toBe(100)
    expect(await other.used()).toBe(100)
  })

  test("a painting of more tiles than one batch is counted whole", async () => {
    const { used, create, paint } = await setup()
    const hashes = Array.from({ length: 2500 }, (_, at) =>
      String(at).padStart(4, "0")
    )
    await paint(await create(), hashes)
    expect(await used()).toBe(2500 * 400)
    // It takes seconds alone, and past the usual 5 beside the other files.
  }, 30_000)

  test("a release counted ahead of its hold comes to nothing", async () => {
    const { t, userId, used } = await setup()
    await t.run(async (ctx) => {
      await ctx.db.insert("blobs", { hash: "a", size: 100, createdAt: 0 })
    })
    for (const refs of [-1, 1])
      await t.mutation(internal.storage.settle, {
        ownerId: userId,
        changes: [{ hash: "a", refs }],
      })
    expect(await used()).toBe(0)
    expect(
      await t.run(async (ctx) => await ctx.db.query("holdings").collect())
    ).toEqual([])
  })
})

describe("duplicating and deleting", () => {
  test("a copy adds nothing, and keeps its tiles counted once the source goes", async () => {
    const { t, artist, used, create, paint } = await setup()
    const documentId = await create()
    await paint(documentId, ["a", "bb"])
    const copyId = await artist.mutation(api.documents.duplicate, {
      documentId,
    })
    expect(await used()).toBe(300)

    await artist.mutation(api.documents.remove, { documentId })
    expect(await used()).toBe(300)

    await artist.mutation(api.documents.remove, { documentId: copyId })
    expect(await used()).toBe(0)
    expect(
      await t.run(async (ctx) => await ctx.db.query("tiles").collect())
    ).toEqual([])
  })

  test("deleting a large painting frees all of it", async () => {
    const { artist, used, create, paint } = await setup()
    const documentId = await create()
    await paint(
      documentId,
      Array.from({ length: 1500 }, (_, at) => `t${at}`)
    )
    await artist.mutation(api.documents.remove, { documentId })
    expect(await used()).toBe(0)
  })
})

describe("an account from before the count", () => {
  /** A document as it was saved before documents were counted. */
  async function older(
    { t, userId }: Awaited<ReturnType<typeof setup>>,
    hashes: string[]
  ) {
    return await t.run(async (ctx) => {
      const documentId = await ctx.db.insert("documents", {
        ownerId: userId,
        name: "Older",
        width: 512,
        height: 512,
        createdAt: 0,
        updatedAt: 0,
      })
      for (const [x, hash] of hashes.entries()) {
        const known = await ctx.db
          .query("blobs")
          .withIndex("by_hash", (q) => q.eq("hash", hash))
          .unique()
        if (!known)
          await ctx.db.insert("blobs", {
            hash,
            size: 100 * hash.length,
            createdAt: 0,
          })
        await ctx.db.insert("tiles", {
          documentId,
          surfaceId: "layer-1",
          x,
          y: 0,
          hash,
          updatedAt: 0,
        })
      }
      return documentId
    })
  }

  test("is counted once, however often it is asked", async () => {
    const account = await setup()
    const { artist, used } = account
    await older(account, ["a", "bb"])
    await older(account, ["a", "ccc"])
    expect(await artist.query(api.storage.usage, {})).toEqual({
      bytes: 0,
      counted: false,
    })

    await artist.mutation(api.storage.count, {})
    await artist.mutation(api.storage.count, {})
    expect(await used()).toBe(600)
    await artist.mutation(api.storage.count, {})
    expect(await used()).toBe(600)
    expect((await artist.query(api.storage.usage, {}))!.counted).toBe(true)
  })

  test("a flush or a deletion before the count adds and takes nothing twice", async () => {
    const account = await setup()
    const { artist, used, paint } = account
    const kept = await older(account, ["a"])
    const gone = await older(account, ["bb"])
    await paint(kept, ["a", "ccc"])
    await artist.mutation(api.documents.remove, { documentId: gone })
    expect(await used()).toBe(0)

    await artist.mutation(api.storage.count, {})
    expect(await used()).toBe(400)
  })
})

describe("what a deleted document leaves", () => {
  type Account = Awaited<ReturnType<typeof setup>>

  /** Restore points put in directly: flushes in one hour are thinned to one. */
  const addPoints = (
    { t }: Account,
    documentId: Id<"documents">,
    count: number
  ) =>
    t.run(async (ctx) => {
      for (let createdAt = 0; createdAt < count; createdAt++)
        await ctx.db.insert("versions", {
          documentId,
          createdAt,
          structure: {},
          tiles: [{ surfaceId: "layer-1", x: 0, y: 0, hash: "a" }],
        })
    })

  /** Which documents still have restore points, and which have tile rows. */
  const named = ({ t }: Account) =>
    t.run(async (ctx) => {
      const ids = async (table: "versions" | "tiles") =>
        [
          ...new Set(
            (await ctx.db.query(table).collect()).map((row) => row.documentId)
          ),
        ].sort()
      return { versions: await ids("versions"), tiles: await ids("tiles") }
    })

  /** Deleted as it once was: the row, and nothing that hung from it. */
  const deleteAsBefore = ({ t }: Account, documentId: Id<"documents">) =>
    t.run(async (ctx) => await ctx.db.delete(documentId))

  test("deleting drops its restore points, a few at a time", async () => {
    const account = await setup()
    const { t, artist, used, create, paint } = account
    const kept = await create()
    await paint(kept, ["a"])
    const gone = await create()
    await paint(gone, ["a", "bb"])
    await addPoints(account, gone, 10)
    const points = () =>
      t.run(async (ctx) =>
        (await ctx.db.query("versions").collect()).filter(
          (version) => version.documentId === gone
        )
      )
    await used()
    const before = (await points()).length

    await artist.mutation(api.documents.remove, { documentId: gone })
    jest.runOnlyPendingTimers()
    await t.finishInProgressScheduledFunctions()
    expect(await points()).toHaveLength(before - 4)
    await used()

    expect(await named(account)).toEqual({ versions: [kept], tiles: [kept] })
  })

  test("documents deleted earlier are cleared, and no other", async () => {
    const account = await setup()
    const { t, used, create, paint } = account
    // More than a batch of each, living and deleted alternately.
    const kept: Id<"documents">[] = []
    const gone: Id<"documents">[] = []
    for (let at = 0; at < 12; at++) {
      const documentId = await create()
      await paint(documentId, ["a", "bb"])
      ;(at % 2 === 0 ? kept : gone).push(documentId)
    }
    await addPoints(account, gone[0]!, 9)
    for (const documentId of gone) await deleteAsBefore(account, documentId)
    const bytes = await used()

    await t.mutation(internal.storage.clearDeleted, {})

    expect(await used()).toBe(bytes)
    expect(await named(account)).toEqual({
      versions: [...kept].sort(),
      tiles: [...kept].sort(),
    })
  })

  test("a deletion still being counted off is left to finish", async () => {
    const account = await setup()
    const { t, artist, used, create, paint } = account
    const documentId = await create()
    await paint(documentId, ["a", "bb"])
    expect(await used()).toBe(300)

    await artist.mutation(api.documents.remove, { documentId })
    await t.mutation(internal.storage.clearDeleted, {})

    expect(await used()).toBe(0)
  })

  test("with nothing stored, clearing does nothing", async () => {
    const account = await setup()
    await account.t.mutation(internal.storage.clearDeleted, {})
    await account.used()
    expect(await named(account)).toEqual({ versions: [], tiles: [] })
  })
})

describe("full", () => {
  async function full() {
    const made = await setup()
    const documentId = await made.create()
    await made.paint(documentId, ["a"])
    await made.used()
    await made.t.run(async (ctx) => {
      await ctx.db.patch(made.userId, { storageBytes: STORAGE_LIMIT_BYTES })
    })
    return { ...made, documentId }
  }

  test("a new document and a copy are refused", async () => {
    const { artist, create, documentId } = await full()
    await expect(create()).rejects.toThrow(STORAGE_FULL)
    await expect(
      artist.mutation(api.documents.duplicate, { documentId })
    ).rejects.toThrow(STORAGE_FULL)
    expect(await artist.query(api.documents.list, {})).toHaveLength(1)
  })

  test("what is already made still opens, syncs, renames and deletes", async () => {
    const { artist, used, paint, documentId } = await full()
    await artist.query(api.documents.get, { documentId })
    await paint(documentId, ["a", "bb"])
    await artist.mutation(api.documents.rename, { documentId, name: "Still" })
    // A painting made signed out is one already made.
    await artist.mutation(api.documents.claimAnonymous, {
      sourceId: "local-00000000-0000-4000-8000-000000000000",
      width: 512,
      height: 512,
    })
    expect(await used()).toBe(STORAGE_LIMIT_BYTES + 200)

    await artist.mutation(api.documents.remove, { documentId })
    expect(await used()).toBe(STORAGE_LIMIT_BYTES - 100)
    await artist.mutation(api.documents.create, { width: 512, height: 512 })
  })

  test("one byte short of full is not", async () => {
    const { t, userId, create } = await full()
    await t.run(async (ctx) => {
      await ctx.db.patch(userId, { storageBytes: STORAGE_LIMIT_BYTES - 1 })
    })
    await create()
  })
})
