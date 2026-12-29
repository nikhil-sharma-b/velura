import { describe, expect, test } from "bun:test"

import { BUILTIN_BRUSHES } from "@/engine/brush/presets"
import { BUILTIN_VECTOR_BRUSHES } from "@/engine/brush/vector-brush"
import {
  migrateLocalBrushes,
  migrateLocalVectorBrushes,
  type BrushUpload,
  type VectorBrushUpload,
} from "@/features/studio/lib/brush-migration"
import type {
  StoredBrush,
  StoredTexture,
} from "@/features/studio/lib/brush-store"
import { createLocalVectorBrushes } from "@/features/studio/lib/local-vector-brush-store"

const pencil = BUILTIN_BRUSHES[0]

function brush(over: Partial<StoredBrush> = {}): StoredBrush {
  return {
    id: "b1",
    name: "Mine",
    set: "Inks",
    order: 0,
    brush: pencil,
    ...over,
  }
}

const paper: StoredTexture = {
  id: "t1",
  name: "Paper",
  texture: { width: 1, height: 1, data: new Uint8Array([128]) },
}

function local(
  brushes: StoredBrush[],
  textures: StoredTexture[] = [],
  favourites: string[] = []
) {
  const kept = { brushes, favourites, textures }
  return {
    read: () => ({ ...kept }),
    dropTextures(ids: readonly string[]) {
      kept.textures = kept.textures.filter(({ id }) => !ids.includes(id))
    },
    keepOnly(remaining: readonly StoredBrush[], starred: readonly string[]) {
      kept.brushes = [...remaining]
      kept.favourites = [...starred]
    },
    kept,
  }
}

const setFavourite = async () => {}

describe("carrying brushes into a new account", () => {
  test("uploads each brush and drops what made it up", async () => {
    const store = local([brush(), brush({ id: "b2", name: "Other" })])
    const saved: string[] = []
    const result = await migrateLocalBrushes({
      local: store,
      remote: {
        save: async (name) => {
          saved.push(name)
          return "remote"
        },
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite,
      },
    })
    expect(saved).toEqual(["Mine", "Other"])
    expect(result).toEqual({ migrated: 2, remaining: 0 })
    expect(store.kept.brushes).toEqual([])
  })

  test("a texture goes up first, and the brushes that named it follow it", async () => {
    const store = local(
      [
        brush({
          brush: {
            ...pencil,
            grain: { textureId: paper.id, scale: 1, depth: 0.5, movement: 0 },
          },
        }),
      ],
      [paper]
    )
    let uploaded: string | undefined
    await migrateLocalBrushes({
      local: store,
      remote: {
        save: async (_name, _set, definition) => {
          uploaded = definition.grain?.textureId
          return "remote"
        },
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite,
      },
    })
    // The local id means nothing on the account: the definition has to point
    // at the row the texture landed in, or the brush arrives untextured.
    expect(uploaded).toBe("remote-texture")
  })

  test("a brush that fails stays on this device to be retried", async () => {
    const store = local([brush(), brush({ id: "b2", name: "Other" })])
    const result = await migrateLocalBrushes({
      local: store,
      remote: {
        save: async (name) => {
          if (name === "Other") throw new Error("offline")
          return "remote"
        },
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite,
      },
    })
    expect(result).toEqual({ migrated: 1, remaining: 1 })
    expect(store.kept.brushes.map((entry) => entry.name)).toEqual(["Other"])
  })

  test("a brush whose texture failed is held back whole, not sent untextured", async () => {
    const store = local(
      [
        brush({
          brush: {
            ...pencil,
            grain: { textureId: paper.id, scale: 1, depth: 0.5, movement: 0 },
          },
        }),
      ],
      [paper]
    )
    const result = await migrateLocalBrushes({
      local: store,
      remote: {
        save: async () => "remote",
        textures: async () => [],
        saveTexture: async () => {
          throw new Error("offline")
        },
        setFavourite,
      },
    })
    expect(result).toEqual({ migrated: 0, remaining: 1 })
    expect(store.kept.brushes.length).toBe(1)
  })

  test("nothing to carry is not a failure", async () => {
    const store = local([])
    expect(
      await migrateLocalBrushes({
        local: store,
        remote: {
          save: async () => "remote",
          textures: async () => [],
          saveTexture: async () => "remote-texture",
          setFavourite,
        },
      })
    ).toEqual({ migrated: 0, remaining: 0 })
  })

  test("favourites follow, an artist's own under the id it has on the account", async () => {
    const store = local(
      [brush(), brush({ id: "b2", name: "Other" })],
      [],
      ["b2", pencil.id, "b1"]
    )
    const starred: string[] = []
    await migrateLocalBrushes({
      local: store,
      remote: {
        save: async (name) => `remote-${name}`,
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite: async (id, favourite) => {
          if (favourite) starred.push(id)
        },
      },
    })
    expect(starred).toEqual(["remote-Other", pencil.id, "remote-Mine"])
    expect(store.kept).toEqual({
      brushes: [],
      favourites: [],
      textures: [],
    })
  })

  test("a star that fails is kept for next time, under the id its brush now has", async () => {
    const store = local(
      [brush(), brush({ id: "b2", name: "Other" })],
      [],
      ["b1", "b2", pencil.id]
    )
    await migrateLocalBrushes({
      local: store,
      remote: {
        save: async (name) => {
          if (name === "Other") throw new Error("offline")
          return "remote-Mine"
        },
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite: async (id) => {
          if (id === "remote-Mine") throw new Error("offline")
        },
      },
    })
    expect(store.kept.brushes.map(({ id }) => id)).toEqual(["b2"])
    expect(store.kept.favourites).toEqual(["remote-Mine", "b2"])
  })

  test("shipped brushes starred with none saved are carried on their own", async () => {
    const store = local([], [], [pencil.id])
    const starred: string[] = []
    const result = await migrateLocalBrushes({
      local: store,
      remote: {
        save: async () => "remote",
        textures: async () => [],
        saveTexture: async () => "remote-texture",
        setFavourite: async (id) => void starred.push(id),
      },
    })
    expect(starred).toEqual([pencil.id])
    expect(store.kept.favourites).toEqual([])
    expect(result).toEqual({ migrated: 0, remaining: 0 })
  })
})

/** An account that keeps the textures it is given. */
function textureAccount() {
  const held: StoredTexture[] = []
  const saved: (string | undefined)[] = []
  const refuses = new Set<string>()
  const remote: BrushUpload = {
    async save(name, _set, definition) {
      if (refuses.has(name)) throw new Error("offline")
      saved.push(definition.grain?.textureId)
      return `remote-${name}`
    },
    textures: async () => [...held],
    async saveTexture(name, texture) {
      if (refuses.has(name)) throw new Error("offline")
      const id = `account-${held.length + 1}`
      held.push({ id, name, texture })
      return id
    },
    setFavourite,
  }
  return { remote, held, saved, refuses }
}

const papered = brush({
  brush: {
    ...pencil,
    grain: { textureId: paper.id, scale: 1, depth: 0.5, movement: 0 },
  },
})

describe("carrying textures over once", () => {
  test("one that reached the account is not sent on the next visit", async () => {
    const store = local([papered], [paper])
    const account = textureAccount()
    const move = () =>
      migrateLocalBrushes({ local: store, remote: account.remote })
    await move()
    await move()
    expect(account.held.length).toBe(1)
    expect(store.kept.textures).toEqual([])
  })

  test("a brush that failed after its texture went up finds it there", async () => {
    const store = local([papered], [paper])
    const account = textureAccount()
    const move = () =>
      migrateLocalBrushes({ local: store, remote: account.remote })
    account.refuses.add("Mine")
    await move()
    // Still here for the brush to draw with, under the id the brush names.
    expect(store.kept.textures).toEqual([paper])
    expect(store.kept.brushes).toEqual([papered])

    account.refuses.clear()
    await move()
    expect(account.held.length).toBe(1)
    expect(account.saved).toEqual(["account-1"])
    expect(store.kept.textures).toEqual([])
  })

  test("one that failed stays in this browser and is tried again", async () => {
    const store = local([], [paper])
    const account = textureAccount()
    const move = () =>
      migrateLocalBrushes({ local: store, remote: account.remote })
    account.refuses.add("Paper")
    await move()
    expect(store.kept.textures).toEqual([paper])

    account.refuses.clear()
    await move()
    expect(account.held.length).toBe(1)
    expect(store.kept.textures).toEqual([])
  })

  test("nothing is sent while the account cannot say what it has", async () => {
    const store = local([papered], [paper])
    const account = textureAccount()
    const result = await migrateLocalBrushes({
      local: store,
      remote: {
        ...account.remote,
        textures: async () => {
          throw new Error("offline")
        },
      },
    })
    expect(result).toEqual({ migrated: 0, remaining: 1 })
    expect(account.held).toEqual([])
    expect(store.kept.textures).toEqual([paper])
  })

  test("another texture by the same name is not taken for it", async () => {
    const store = local([papered], [paper])
    const account = textureAccount()
    account.held.push({
      ...paper,
      id: "other",
      texture: { width: 1, height: 1, data: new Uint8Array([7]) },
    })
    await migrateLocalBrushes({ local: store, remote: account.remote })
    expect(account.saved).toEqual(["account-2"])
  })
})

const solid = BUILTIN_VECTOR_BRUSHES[0]
const ROPE = "vector:rope"

/** Three vector brushes in two sets, the last two starred, and a shipped star. */
async function vectorBrowser() {
  const entries = new Map<string, string>()
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
  }
  const local = createLocalVectorBrushes(storage)
  await local.save("Broad", "Inks", solid)
  const fine = await local.save("Fine", "Inks", solid)
  const loose = await local.save("Loose", "", solid)
  await local.move(fine, "Inks", 0)
  for (const id of [loose, ROPE, fine]) await local.setFavourite(id, true)
  return {
    ids: { fine, loose },
    /** What the browser holds, read afresh as the next visit reads it. */
    reopen: () => createLocalVectorBrushes(storage),
    kept: () => {
      const { brushes, favourites } = createLocalVectorBrushes(storage).read()
      return { brushes: brushes.map(({ name }) => name), favourites }
    },
  }
}

/** An account that takes vector brushes, apart from what `refuses` names. */
function vectorAccount() {
  const saved: { name: string; set: string }[] = []
  const starred: string[] = []
  const refuses = new Set<string>()
  const remote: VectorBrushUpload = {
    async save(name, set, brush) {
      if (refuses.has(name)) throw new Error("offline")
      expect(brush).toEqual({ ...solid, id: brush.id, name })
      saved.push({ name, set })
      return `remote-${name}`
    },
    async setFavourite(id) {
      if (refuses.has(id)) throw new Error("offline")
      starred.push(id)
    },
  }
  return { remote, saved, starred, refuses }
}

describe("carrying vector brushes into a new account", () => {
  test("each goes up into its set, in its order there, and its star follows", async () => {
    const browser = await vectorBrowser()
    const account = vectorAccount()
    expect(
      await migrateLocalVectorBrushes({
        local: browser.reopen(),
        remote: account.remote,
      })
    ).toEqual({ migrated: 3, remaining: 0 })
    const inks = account.saved.filter(({ set }) => set === "Inks")
    expect(inks.map(({ name }) => name)).toEqual(["Fine", "Broad"])
    expect(account.saved).toContainEqual({ name: "Loose", set: "My brushes" })
    expect(account.starred).toEqual(["remote-Loose", ROPE, "remote-Fine"])
    expect(browser.kept()).toEqual({ brushes: [], favourites: [] })
  })

  test("one that fails stays with its set and star, and goes up alone next time", async () => {
    const browser = await vectorBrowser()
    const account = vectorAccount()
    account.refuses.add("Fine")
    expect(
      await migrateLocalVectorBrushes({
        local: browser.reopen(),
        remote: account.remote,
      })
    ).toEqual({ migrated: 2, remaining: 1 })
    expect(browser.kept()).toEqual({
      brushes: ["Fine"],
      favourites: [browser.ids.fine],
    })
    expect(browser.reopen().read().brushes[0].set).toBe("Inks")

    account.refuses.clear()
    account.saved.length = account.starred.length = 0
    expect(
      await migrateLocalVectorBrushes({
        local: browser.reopen(),
        remote: account.remote,
      })
    ).toEqual({ migrated: 1, remaining: 0 })
    expect(account.saved).toEqual([{ name: "Fine", set: "Inks" }])
    expect(account.starred).toEqual(["remote-Fine"])
    expect(browser.kept()).toEqual({ brushes: [], favourites: [] })
  })

  test("a star that fails waits under the account's id, without its brush", async () => {
    const browser = await vectorBrowser()
    const account = vectorAccount()
    account.refuses.add("remote-Loose")
    const move = async () =>
      await migrateLocalVectorBrushes({
        local: browser.reopen(),
        remote: account.remote,
      })
    expect(await move()).toEqual({ migrated: 3, remaining: 0 })
    expect(browser.kept()).toEqual({
      brushes: [],
      favourites: ["remote-Loose"],
    })
    account.refuses.clear()
    expect(await move()).toEqual({ migrated: 0, remaining: 0 })
    expect(account.saved.length).toBe(3)
    expect(account.starred).toEqual([ROPE, "remote-Fine", "remote-Loose"])
    expect(browser.kept().favourites).toEqual([])
  })

  test("a move cut short has already let go of what went up", async () => {
    const browser = await vectorBrowser()
    const account = vectorAccount()
    // The tab closes with the second brush on its way: no answer ever comes.
    const second = new Promise<void>((reached) => {
      void migrateLocalVectorBrushes({
        local: browser.reopen(),
        remote: {
          ...account.remote,
          save: (...brush) => {
            if (account.saved.length === 0) return account.remote.save(...brush)
            reached()
            return new Promise<string>(() => {})
          },
        },
      })
    })
    await second
    const [first] = account.saved
    const left = ["Fine", "Broad", "Loose"].filter((n) => n !== first.name)
    expect(browser.kept().brushes.sort()).toEqual(left.sort())
    expect(browser.kept().favourites).toContain(ROPE)
  })
})
