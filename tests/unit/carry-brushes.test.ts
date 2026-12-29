import { describe, expect, test } from "bun:test"
import { convexTest } from "convex-test"
import { getFunctionName, type FunctionReference } from "convex/server"

import { api } from "@/convex/_generated/api"
import schema from "@/convex/schema"
import { BUILTIN_BRUSHES } from "@/engine/brush/presets"
import {
  BUILTIN_VECTOR_BRUSHES,
  parseVectorBrush,
  type VectorBrush,
} from "@/engine/brush/vector-brush"
import type { VectorObject } from "@/engine/doc/vector-scene"
import { tessellateObject } from "@/engine/geom/tessellate"
import { carryBrushes } from "@/features/library/lib/carry-brushes"
import { createLocalBrushes } from "@/features/studio/lib/local-brush-store"
import { createLocalVectorBrushes } from "@/features/studio/lib/local-vector-brush-store"

/**
 * Signing in with brushes of both kinds in the browser (app redesign code
 * 41): the browser's own stores at one end, the account's functions at the
 * other.
 */

const modules = {
  "./_generated/api.js": () => import("@/convex/_generated/api"),
  "./_generated/server.js": () => import("@/convex/_generated/server"),
  "./auth.ts": () => import("@/convex/auth"),
  "./brushes.ts": () => import("@/convex/brushes"),
  "./vectorBrushes.ts": () => import("@/convex/vectorBrushes"),
}

async function account() {
  const t = convexTest(schema, modules)
  const subject = await t.run(
    async (ctx) => await ctx.db.insert("users", { email: "artist@example.com" })
  )
  const artist = t.withIdentity({ subject })
  return {
    artist,
    // The mutations are the client's own, called as the artist signed in.
    client: artist as unknown as Parameters<typeof carryBrushes>[0],
  }
}

function browserStorage() {
  const entries = new Map<string, string>()
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
  }
}

const pencil = BUILTIN_BRUSHES[0]
/** The first shipped brush of each kind. */
const kinds = [
  ...new Map(
    BUILTIN_VECTOR_BRUSHES.toReversed().map((brush) => [brush.kind, brush])
  ).values(),
]

const stroke = (definition: VectorBrush): VectorObject => ({
  id: "stroke",
  geometry: {
    kind: "path",
    closed: false,
    nodes: [
      [20, 20, 6],
      [80, 60, 12],
      [160, 30, 4],
    ].map(([x, y, width]) => ({
      x,
      y,
      width,
      in: null,
      out: null,
      type: "cusp" as const,
    })),
  },
  transform: [1, 0, 0, 1, 0, 0],
  style: {
    fill: null,
    stroke: {
      color: "#000000",
      opacity: 1,
      width: 12,
      cap: "round",
      join: "round",
    },
  },
  brush: { definition, seed: 7 },
})

describe("signing in with brushes in this browser", () => {
  test("both kinds move, are counted together, and are not moved again", async () => {
    const storage = browserStorage()
    const raster = createLocalBrushes(storage)
    await raster.save("My pencil", "Inks", pencil)
    const vector = createLocalVectorBrushes(storage)
    await vector.save("Broad", "Inks", BUILTIN_VECTOR_BRUSHES[0])
    const fine = await vector.save("Fine", "Inks", BUILTIN_VECTOR_BRUSHES[0])
    await vector.move(fine, "Inks", 0)
    for (const id of ["vector:rope", fine]) await vector.setFavourite(id, true)

    const { artist, client } = await account()
    expect(await carryBrushes(client, storage)).toEqual({
      migrated: 3,
      remaining: 0,
    })
    const rows = await artist.query(api.vectorBrushes.list, {})
    expect(rows.map((row) => [row.set, row.definition.name])).toEqual([
      ["Inks", "Fine"],
      ["Inks", "Broad"],
    ])
    expect(await artist.query(api.brushes.favourites, {})).toEqual([
      "vector:rope",
      rows[0]._id,
    ])

    expect(await carryBrushes(client, storage)).toEqual({
      migrated: 0,
      remaining: 0,
    })
    expect(await artist.query(api.vectorBrushes.list, {})).toHaveLength(2)
    expect(await artist.query(api.brushes.list, {})).toHaveLength(1)
  })

  test("a texture reaches the account once over two visits and a failed brush", async () => {
    const storage = browserStorage()
    const local = createLocalBrushes(storage)
    const texture = await local.saveTexture("Paper", {
      width: 2,
      height: 1,
      data: new Uint8Array([10, 200]),
    })
    await local.save("My paper", "Inks", {
      ...pencil,
      grain: { textureId: texture, scale: 1, depth: 0.5, movement: 0 },
    })

    const { artist, client } = await account()
    let refused = true
    const flaky = {
      query: artist.query,
      mutation: async (
        mutation: FunctionReference<"mutation">,
        args: Record<string, unknown>
      ) => {
        if (refused && getFunctionName(mutation) === "brushes:save")
          throw new Error("offline")
        return await artist.mutation(mutation, args)
      },
    } as unknown as typeof client

    expect(await carryBrushes(flaky, storage)).toEqual({
      migrated: 0,
      remaining: 1,
    })
    refused = false
    expect(await carryBrushes(flaky, storage)).toEqual({
      migrated: 1,
      remaining: 0,
    })
    const textures = await artist.query(api.brushes.listTextures, {})
    expect(textures).toHaveLength(1)
    const [row] = await artist.query(api.brushes.list, {})
    expect(row.definition.grain.textureId).toBe(textures[0]._id)
    expect(createLocalBrushes(storage).read().textures).toEqual([])
  })

  test.each(kinds.map((brush) => [brush.kind, brush] as const))(
    "a %s stroke looks the same with the brush the account has",
    async (_kind, shipped) => {
      const storage = browserStorage()
      const local = createLocalVectorBrushes(storage)
      await local.save("Mine", "", shipped)
      const before = local.read().brushes[0].brush

      const { artist, client } = await account()
      await carryBrushes(client, storage)
      const [row] = await artist.query(api.vectorBrushes.list, {})
      const after = parseVectorBrush({ ...row.definition, id: row._id })
      expect(after).toEqual({ ...before, id: row._id })
      const drawn = tessellateObject(stroke(before))
      expect(drawn.stroke).not.toBeNull()
      expect(tessellateObject(stroke(after))).toEqual(drawn)
    }
  )
})
