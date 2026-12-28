import { describe, expect, test } from "bun:test"

import { createMemoryBlobStore } from "../../engine/store/blob-store"
import { createDocumentStore } from "../../engine/store/document-store"
import {
  migrateAnonymousDocuments,
  type AnonymousMigrationRemote,
} from "../../features/studio/lib/anonymous-migration"
import type { RemoteIndex } from "../../engine/store/cloud-sync"
import { emptyStructure } from "./helpers/anonymous-migration-fixtures"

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
})
