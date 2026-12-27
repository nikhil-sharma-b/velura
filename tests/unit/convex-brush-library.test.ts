import { describe, expect, test } from "bun:test"
import { convexTest } from "convex-test"

import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { DEFAULT_BRUSH_SET } from "@/convex/lib/brush"
import schema from "@/convex/schema"
import { BUILTIN_BRUSHES } from "@/engine/brush/presets"
import { BUILTIN_VECTOR_BRUSHES } from "@/engine/brush/vector-brush"

/**
 * What the one library for raster and vector brushes keeps on the account
 * (app redesign code 23): the brushes an artist starred, and the sets their
 * vector brushes are in, as raster ones always were.
 */

const modules = {
  "./_generated/api.js": () => import("@/convex/_generated/api"),
  "./_generated/server.js": () => import("@/convex/_generated/server"),
  "./auth.ts": () => import("@/convex/auth"),
  "./brushes.ts": () => import("@/convex/brushes"),
  "./vectorBrushes.ts": () => import("@/convex/vectorBrushes"),
}

const setup = () => convexTest(schema, modules)

async function signIn(t: ReturnType<typeof setup>, email: string) {
  const userId: Id<"users"> = await t.run(
    async (ctx) => await ctx.db.insert("users", { email })
  )
  return { userId, artist: t.withIdentity({ subject: userId }) }
}

const pencil = BUILTIN_BRUSHES[0]
const solid = BUILTIN_VECTOR_BRUSHES[0]

describe("favourites on the account", () => {
  test("hold shipped brushes and the artist's own, in the order they were starred", async () => {
    const t = setup()
    const { artist } = await signIn(t, "artist@example.com")
    const own = await artist.mutation(api.vectorBrushes.save, {
      definition: solid,
    })
    for (const brushId of [own, "vector:rope", pencil.id])
      await artist.mutation(api.brushes.setFavourite, {
        brushId,
        favourite: true,
      })
    expect(await artist.query(api.brushes.favourites, {})).toEqual([
      own,
      "vector:rope",
      pencil.id,
    ])
  })

  test("starring twice keeps one, and unstarring lets it go", async () => {
    const t = setup()
    const { artist } = await signIn(t, "artist@example.com")
    const star = (favourite: boolean) =>
      artist.mutation(api.brushes.setFavourite, {
        brushId: pencil.id,
        favourite,
      })
    await star(true)
    await star(true)
    expect(await artist.query(api.brushes.favourites, {})).toEqual([pencil.id])
    await star(false)
    await star(false)
    expect(await artist.query(api.brushes.favourites, {})).toEqual([])
  })

  test("are one artist's, and none when signed out", async () => {
    const t = setup()
    const { artist } = await signIn(t, "artist@example.com")
    const { artist: other } = await signIn(t, "other@example.com")
    const star = { brushId: pencil.id, favourite: true }
    await artist.mutation(api.brushes.setFavourite, star)
    expect(await other.query(api.brushes.favourites, {})).toEqual([])
    expect(await t.query(api.brushes.favourites, {})).toEqual([])
    await expect(t.mutation(api.brushes.setFavourite, star)).rejects.toThrow(
      "Sign in"
    )
  })

  test("a deleted brush takes its star with it", async () => {
    const t = setup()
    const { artist } = await signIn(t, "artist@example.com")
    const raster = await artist.mutation(api.brushes.save, {
      name: "Mine",
      definition: pencil,
    })
    const vector = await artist.mutation(api.vectorBrushes.save, {
      definition: solid,
    })
    for (const brushId of [raster, vector, pencil.id])
      await artist.mutation(api.brushes.setFavourite, {
        brushId,
        favourite: true,
      })
    await artist.mutation(api.brushes.remove, { brushId: raster })
    await artist.mutation(api.vectorBrushes.remove, { brushId: vector })
    expect(await artist.query(api.brushes.favourites, {})).toEqual([pencil.id])
  })
})

describe("vector brushes in sets on the account", () => {
  const shelved = (
    rows: readonly { definition: { name: string }; set: string }[]
  ) => rows.map((row) => [row.set, row.definition.name])

  test("one saved without a set, as all once were, is in My brushes", async () => {
    const t = setup()
    const { artist, userId } = await signIn(t, "artist@example.com")
    // Rows from before vector brushes had sets.
    await t.run(async (ctx) => {
      for (const name of ["First", "Second"])
        await ctx.db.insert("vectorBrushes", {
          ownerId: userId,
          definition: { ...solid, name },
          updatedAt: 0,
        })
    })
    await artist.mutation(api.vectorBrushes.save, {
      definition: { ...solid, name: "Third" },
    })
    expect(shelved(await artist.query(api.vectorBrushes.list, {}))).toEqual([
      [DEFAULT_BRUSH_SET, "First"],
      [DEFAULT_BRUSH_SET, "Second"],
      [DEFAULT_BRUSH_SET, "Third"],
    ])
  })

  test("one is saved into a set, and moved between sets and within one", async () => {
    const t = setup()
    const { artist, userId } = await signIn(t, "artist@example.com")
    const old = await t.run(
      async (ctx) =>
        await ctx.db.insert("vectorBrushes", {
          ownerId: userId,
          definition: { ...solid, name: "Old" },
          updatedAt: 0,
        })
    )
    for (const name of ["Fine", "Broad"])
      await artist.mutation(api.vectorBrushes.save, {
        set: "  My   inks ",
        definition: { ...solid, name },
      })
    await artist.mutation(api.vectorBrushes.move, {
      brushId: old,
      set: "My inks",
      index: 1,
    })
    expect(shelved(await artist.query(api.vectorBrushes.list, {}))).toEqual([
      ["My inks", "Fine"],
      ["My inks", "Old"],
      ["My inks", "Broad"],
    ])
  })

  test("another artist's brush cannot be moved", async () => {
    const t = setup()
    const { artist } = await signIn(t, "artist@example.com")
    const { artist: other } = await signIn(t, "other@example.com")
    const brushId = await artist.mutation(api.vectorBrushes.save, {
      definition: solid,
    })
    await expect(
      other.mutation(api.vectorBrushes.move, { brushId, set: "X", index: 0 })
    ).rejects.toThrow("does not exist")
  })
})
