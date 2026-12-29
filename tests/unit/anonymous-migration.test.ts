import { describe, expect, test } from "bun:test"

import { createMemoryBlobStore } from "../../engine/store/blob-store"
import { createDocumentStore } from "../../engine/store/document-store"
import {
  migrateAnonymousDocuments,
  type AnonymousMigrationRemote,
} from "../../features/studio/lib/anonymous-migration"
import {
  hydrateFromRemote,
  type RemoteIndex,
} from "../../engine/store/cloud-sync"
import { emptyStructure } from "./helpers/anonymous-migration-fixtures"
import { createFakeCloud } from "./helpers/fake-cloud"

const manifest = (id: string, hash: string) => ({
  version: 1 as const,
  id,
  name: `Drawing ${id}`,
  width: 256,
  height: 256,
  structure: emptyStructure(id),
  surfaces: [{ surfaceId: `layer-${id}`, tiles: [{ x: 0, y: 0, hash }] }],
  updatedAt: 10,
})

function remoteThat(records: {
  claims: string[]
  names?: (string | undefined)[]
  commits: { id: string; hash: string }[]
}): AnonymousMigrationRemote {
  return {
    async claimDocument(source) {
      records.claims.push(source.id)
      records.names?.push(source.name)
      return `cloud-${source.id}`
    },
    forDocument(documentId): RemoteIndex {
      return {
        async missingHashes(hashes) {
          return hashes
        },
        async presignUploads(hashes) {
          return hashes.map((hash) => ({ hash, url: `put:${hash}` }))
        },
        async presignAssetUploads(ids) {
          return ids.map((id) => ({ id, url: `put:${id}` }))
        },
        async presignAssetDownloads(ids) {
          return ids.map((id) => ({ id, url: `get:${id}` }))
        },
        async commitFlush(payload) {
          records.commits.push({
            id: documentId,
            hash: payload.tiles[0]!.hash,
          })
        },
        async documentMeta() {
          throw new Error("unused")
        },
        async tileIndex() {
          throw new Error("unused")
        },
        async presignDownloads() {
          throw new Error("unused")
        },
        async listVersions() {
          return []
        },
        async versionSnapshot() {
          throw new Error("unused")
        },
      }
    },
  }
}

describe("anonymous account migration", () => {
  test("merges every local anonymous document and clears only its confirmed manifest", async () => {
    const blobs = createMemoryBlobStore()
    const local = createDocumentStore(blobs)
    await local.save(
      manifest("local-one", "hash-1"),
      async () => new Uint16Array([1])
    )
    await local.save(
      manifest("local-two", "hash-2"),
      async () => new Uint16Array([2])
    )
    await local.save(
      manifest("owned-document", "hash-3"),
      async () => new Uint16Array([3])
    )
    const records = {
      claims: [] as string[],
      names: [] as (string | undefined)[],
      commits: [] as { id: string; hash: string }[],
    }

    const result = await migrateAnonymousDocuments({
      blobs,
      remote: remoteThat(records),
      put: async () => {},
    })

    expect(result).toEqual({ migrated: 2, remaining: 0 })
    expect(records.claims).toEqual(["local-one", "local-two"])
    // The name each was given here goes with it.
    expect(records.names).toEqual(["Drawing local-one", "Drawing local-two"])
    expect(records.commits).toEqual([
      { id: "cloud-local-one", hash: "hash-1" },
      { id: "cloud-local-two", hash: "hash-2" },
    ])
    expect(await local.load("local-one")).toBeNull()
    expect(await local.load("local-two")).toBeNull()
    expect(await local.load("owned-document")).not.toBeNull()
  })

  test("retains failed work and retries safely", async () => {
    const blobs = createMemoryBlobStore()
    const local = createDocumentStore(blobs)
    await local.save(
      manifest("local-one", "hash-1"),
      async () => new Uint16Array([1])
    )
    let attempts = 0
    const records = {
      claims: [] as string[],
      commits: [] as { id: string; hash: string }[],
    }
    const remote = remoteThat(records)
    const first = await migrateAnonymousDocuments({
      blobs,
      remote,
      put: async () => {
        attempts++
        throw new Error("offline")
      },
      retry: { sleep: async () => {} },
    })

    expect(first).toEqual({ migrated: 0, remaining: 1 })
    expect(await local.load("local-one")).not.toBeNull()

    const second = await migrateAnonymousDocuments({
      blobs,
      remote,
      put: async () => {
        attempts++
      },
    })
    expect(second).toEqual({ migrated: 1, remaining: 0 })
    expect(attempts).toBe(5)
    expect(await local.load("local-one")).toBeNull()
  })

  test("does not clear a manifest advanced by another tab during upload", async () => {
    const blobs = createMemoryBlobStore()
    const local = createDocumentStore(blobs)
    await local.save(
      manifest("local-one", "hash-1"),
      async () => new Uint16Array([1])
    )
    const records = {
      claims: [] as string[],
      commits: [] as { id: string; hash: string }[],
    }
    const remote = remoteThat(records)
    const commit = remote.forDocument("cloud-local-one").commitFlush
    remote.forDocument = (documentId) => ({
      ...remoteThat(records).forDocument(documentId),
      async commitFlush(payload) {
        await local.save(
          { ...manifest("local-one", "hash-2"), updatedAt: 11 },
          async () => new Uint16Array([2])
        )
        await commit(payload)
      },
    })

    expect(
      await migrateAnonymousDocuments({
        blobs,
        remote,
        put: async () => {},
      })
    ).toEqual({ migrated: 0, remaining: 1 })
    expect((await local.load("local-one"))?.surfaces[0]?.tiles[0]?.hash).toBe(
      "hash-2"
    )
  })

  /** Three drawings on this device, and what happens as they move. */
  async function moveThree(refused?: string) {
    const blobs = createMemoryBlobStore()
    const local = createDocumentStore(blobs)
    for (const id of ["local-one", "local-two", "local-three"])
      await local.save(
        manifest(id, `hash-${id}`),
        async () => new Uint16Array([1])
      )
    const claims: string[] = []
    const moved: string[] = []
    const remote = remoteThat({ claims, commits: [] })
    const claim = remote.claimDocument
    remote.claimDocument = async (source) => {
      const documentId = await claim(source)
      if (source.id === refused) throw new Error("out of reach")
      return documentId
    }
    const result = await migrateAnonymousDocuments({
      blobs,
      remote,
      put: async () => {},
      first: "local-two",
      onMoved: ({ id }, documentId) => {
        // Told in turn, before the next one is begun.
        moved.push(`${id} as ${documentId} of ${claims.length}`)
      },
    })
    return { result, claims, moved, left: (await local.list()).length }
  }

  test("moves the one that is waited for before the others, and says when each has", async () => {
    const { result, claims, moved, left } = await moveThree()
    expect(claims[0]).toBe("local-two")
    expect(claims.toSorted()).toEqual(["local-one", "local-three", "local-two"])
    expect(moved[0]).toBe("local-two as cloud-local-two of 1")
    expect(moved).toHaveLength(3)
    expect(result).toEqual({ migrated: 3, remaining: 0 })
    expect(left).toBe(0)
  })

  test("says nothing of one that did not move, and goes on to the others", async () => {
    const { result, claims, moved, left } = await moveThree("local-two")
    expect(claims[0]).toBe("local-two")
    expect(moved.some((line) => line.startsWith("local-two"))).toBe(false)
    expect(result).toEqual({ migrated: 2, remaining: 1 })
    expect(left).toBe(1)
  })

  /** Three drawings painted one after another, the second the latest. */
  async function threeInTurn() {
    const blobs = createMemoryBlobStore()
    const local = createDocumentStore(blobs)
    for (const [id, updatedAt] of [
      ["local-one", 1],
      ["local-two", 3],
      ["local-three", 2],
    ] as const)
      await local.save(
        { ...manifest(id, `hash-${id}`), updatedAt },
        async () => new Uint16Array([1])
      )
    return blobs
  }

  test("tells of all of them newest first, and moves the oldest first", async () => {
    const claims: string[] = []
    let found: string[] = []
    await migrateAnonymousDocuments({
      blobs: await threeInTurn(),
      remote: remoteThat({ claims, commits: [] }),
      put: async () => {},
      onFound: (manifests) => {
        // Before any of it goes.
        expect(claims).toEqual([])
        found = manifests.map(({ id }) => id)
      },
    })
    expect(found).toEqual(["local-two", "local-three", "local-one"])
    // So the library, newest edit first, ends up as they were painted.
    expect(claims).toEqual(["local-one", "local-three", "local-two"])
  })

  test("names the one that stays on this device", async () => {
    const remote = remoteThat({ claims: [], commits: [] })
    const claim = remote.claimDocument
    remote.claimDocument = async (source) => {
      if (source.id === "local-three") throw new Error("out of reach")
      return claim(source)
    }
    const failed: string[] = []
    await migrateAnonymousDocuments({
      blobs: await threeInTurn(),
      remote,
      put: async () => {},
      onFailed: ({ id }) => failed.push(id),
    })
    expect(failed).toEqual(["local-three"])
  })

  test("sends a picture where this device can draw one, and moves the rest without", async () => {
    const remote = remoteThat({ claims: [], commits: [] })
    const committed: string[] = []
    const forDocument = remote.forDocument
    remote.forDocument = (documentId) => ({
      ...forDocument(documentId),
      presignPreviewUpload: async () => ({
        url: `put:preview-${documentId}`,
        key: documentId,
      }),
      commitPreview: async (key) => {
        committed.push(key)
      },
    })
    const uploads: string[] = []
    const told: string[] = []
    const result = await migrateAnonymousDocuments({
      blobs: await threeInTurn(),
      remote,
      put: async (url) => void uploads.push(url),
      picture: async ({ id }) => {
        if (id === "local-one") return new Uint8Array([137])
        if (id === "local-two") throw new Error("no GPU")
        return undefined
      },
      onPreview: (documentId) => told.push(documentId),
    })
    expect(result).toEqual({ migrated: 3, remaining: 0 })
    expect(committed).toEqual(["cloud-local-one"])
    expect(told).toEqual(["cloud-local-one"])
    expect(uploads).toContain("put:preview-cloud-local-one")
  })
})

describe("a carried painting with placed images", () => {
  const photo = new Uint8Array([255, 216, 255, 224])
  const asset = (id: string) => ({
    id,
    mime: "image/jpeg",
    width: 100,
    height: 50,
  })

  const placed = (id: string, name: string) => ({
    ...emptyStructure(id).layers[0]!,
    name,
    image: true,
    placed: {
      asset: asset(id),
      placement: {
        x: 0,
        y: 0,
        width: 100,
        height: 50,
        rotation: 0,
        flipX: false,
        flipY: false,
      },
    },
  })

  /** A painting with two photos in it, one of them in a group. */
  const painting = {
    ...manifest("local-one", "hash-1"),
    structure: {
      ...emptyStructure("local-one"),
      layers: [
        placed("photo-1", "Harbour"),
        {
          ...emptyStructure("group").layers[0]!,
          kind: "group" as const,
          children: [placed("photo-2", "Gull")],
        },
      ],
    },
    assets: [asset("photo-1"), asset("photo-2")],
  }

  /** Carries it, from a device that still holds the originals `held` names. */
  async function carry(held: string[], cloud = createFakeCloud()) {
    const blobs = createMemoryBlobStore()
    await createDocumentStore(blobs).save(
      { ...painting, assets: held.map(asset) },
      async () => new Uint16Array([1]),
      async () => photo
    )
    const without: (readonly string[])[] = []
    const result = await migrateAnonymousDocuments({
      blobs,
      remote: {
        claimDocument: async () => "cloud-one",
        forDocument: () => cloud.remote,
      },
      put: cloud.put,
      onMoved: (_, __, layers) => without.push(layers),
    })
    return { result, without, cloud }
  }

  /** Opens it on a device that has never seen it. */
  async function openElsewhere(cloud: ReturnType<typeof createFakeCloud>) {
    const local = createDocumentStore(createMemoryBlobStore())
    const opened = await hydrateFromRemote({
      documentId: "cloud-one",
      remote: cloud.remote,
      local,
      get: cloud.get,
    })
    return { local, opened }
  }

  test("takes their originals with it", async () => {
    const { result, without, cloud } = await carry(["photo-1", "photo-2"])
    expect(result).toEqual({ migrated: 1, remaining: 0 })
    expect(without).toEqual([[]])

    const { local, opened } = await openElsewhere(cloud)
    expect(opened?.assets).toEqual([asset("photo-1"), asset("photo-2")])
    expect(await local.readAsset("photo-1")).toEqual(photo)
    expect(await local.readAsset("photo-2")).toEqual(photo)
  })

  test("moves without one this device has lost, names it, and still opens", async () => {
    const { result, without, cloud } = await carry(["photo-1"])
    expect(result).toEqual({ migrated: 1, remaining: 0 })
    expect(without).toEqual([["Gull"]])

    const { local, opened } = await openElsewhere(cloud)
    expect(opened?.assets).toEqual([asset("photo-1")])
    expect(await local.readAsset("photo-1")).toEqual(photo)
    expect(await local.readAsset("photo-2")).toBeNull()
    // The tree still names it, for a device that may hold it.
    expect(opened?.structure).toEqual(painting.structure)
    expect(await local.readTile("hash-1")).not.toBeNull()
  })

  test("has lost nothing where the account already holds the original", async () => {
    const cloud = createFakeCloud()
    await cloud.put("put:photo-2", photo)
    const { without } = await carry(["photo-1"], cloud)
    expect(without).toEqual([[]])
    const { local } = await openElsewhere(cloud)
    expect(await local.readAsset("photo-2")).toEqual(photo)
  })
})
