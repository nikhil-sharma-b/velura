import { describe, expect, test } from "bun:test"

import {
  createCloudSync,
  loadVersionTiles,
  type RemoteIndex,
} from "../../engine/store/cloud-sync"
import { encodeTile } from "../../engine/store/tile-codec"
import type { DocumentStructure } from "../../engine/doc/structure"
import { surfaces } from "./helpers/cloud-sync-fixtures"

const STRUCTURE: DocumentStructure = {
  layers: [],
  activeLayerId: "",
  paintingMask: false,
}

/** A fake backend: an in-memory hash ledger plus a call log for assertions. */
function createFakeRemote() {
  const knownHashes = new Set<string>()
  const puts: string[] = []
  const commits: Parameters<RemoteIndex["commitFlush"]>[0][] = []
  const uploaded = new Map<string, Uint8Array>()

  const remote: RemoteIndex = {
    async missingHashes(hashes) {
      return hashes.filter((hash) => !knownHashes.has(hash))
    },
    async presignUploads(hashes) {
      return hashes.map((hash) => ({ hash, url: `https://r2.test/${hash}` }))
    },
    async presignPreviewUpload() {
      return { url: "https://r2.test/preview.png", key: "preview-key" }
    },
    async commitPreview() {},
    async commitFlush(payload) {
      commits.push(payload)
      for (const blob of payload.uploaded) knownHashes.add(blob.hash)
    },
    async documentMeta() {
      return { width: 512, height: 512, structure: STRUCTURE, updatedAt: 0 }
    },
    async tileIndex() {
      return []
    },
    async listVersions() {
      return []
    },
    async versionSnapshot() {
      throw new Error("This fake keeps no restore points.")
    },
    async presignDownloads(hashes) {
      return hashes.map((hash) => ({ hash, url: `https://r2.test/${hash}` }))
    },
    async presignAssetUploads(ids) {
      return ids.map((id) => ({ id, url: `https://r2.test/assets/${id}` }))
    },
    async presignAssetDownloads(ids) {
      return ids.map((id) => ({ id, url: `https://r2.test/assets/${id}` }))
    },
  }

  return { remote, knownHashes, puts, commits, uploaded }
}

function fakePut(puts: string[], uploaded: Map<string, Uint8Array>) {
  return async (url: string, bytes: Uint8Array) => {
    puts.push(url)
    uploaded.set(url, bytes)
  }
}

function texelsFor(hash: string) {
  return new Uint16Array(4).fill(hash.length)
}

describe("flush", () => {
  test("every flush uploads a fresh flattened preview, including an empty document", async () => {
    const { remote, puts, commits } = createFakeRemote()
    let preview = 0
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      preview: async () => ({
        preview: new Uint8Array([137, 80, 78, 71, ++preview]),
      }),
      put: fakePut(puts, new Map()),
    })

    await sync.flush()
    await sync.flush()

    expect(puts).toEqual([
      "https://r2.test/preview.png",
      "https://r2.test/preview.png",
    ])
    expect(commits).toHaveLength(2)
    expect(sync.metrics()).toEqual({ putCount: 2, mutationCount: 4 })
  })

  test("hands the preview to the host as soon as it is made, and says which version it became", async () => {
    const { remote, puts } = createFakeRemote()
    remote.commitPreview = async () => 7
    const seen: {
      bytes: Uint8Array
      committed: Promise<number | undefined>
    }[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      preview: async () => ({
        preview: new Uint8Array([137, 80, 78, 71]),
      }),
      onPreview: (preview) => seen.push(preview),
      put: fakePut(puts, new Map()),
    })

    await sync.flush()

    expect(seen).toHaveLength(1)
    expect([...seen[0]!.bytes]).toEqual([137, 80, 78, 71])
    expect(await seen[0]!.committed).toBe(7)
  })

  test("a preview whose flush fails is reported as never committed", async () => {
    const { remote, puts } = createFakeRemote()
    remote.commitFlush = async () => {
      throw new Error("Simulated network outage.")
    }
    const seen: Promise<number | undefined>[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      preview: async () => ({
        preview: new Uint8Array([137, 80, 78, 71]),
      }),
      onPreview: (preview) => seen.push(preview.committed),
      put: fakePut(puts, new Map()),
    })

    await sync.flush()

    expect(seen).toHaveLength(1)
    await expect(seen[0]!).rejects.toThrow("Simulated network outage.")
  })

  test("says it is syncing the moment a flush starts, and not once it ends", async () => {
    const { remote, puts } = createFakeRemote()
    const seen: string[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, new Map()),
      onStatusChange: () => seen.push(sync.status()),
    })

    await sync.flush()

    expect(seen[0]).toBe("syncing")
    expect(seen.at(-1)).toBe("fully-synced")
  })

  test("names as removed only the tiles this device knew the document had", async () => {
    const { remote, puts, commits } = createFakeRemote()
    let doc = surfaces([
      { surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" },
      { surfaceId: "layer-1", x: 1, y: 0, hash: "hash-b" },
    ])
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, new Map()),
    })
    // What this device opened: its own two tiles. A tile another device
    // wrote that this one never saw is not in here, and must never be
    // named as removed by it.
    sync.seedKnown(doc)

    await sync.flush()
    expect(commits.at(-1)!.removed).toEqual([])

    // An erase back to nothing, or a restore to an earlier state.
    doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    await sync.flush()
    expect(commits.at(-1)!.removed).toEqual([
      { surfaceId: "layer-1", x: 1, y: 0 },
    ])

    // Once said, not said again.
    await sync.flush()
    expect(commits.at(-1)!.removed).toEqual([])
  })

  test("uploads a new hash once, then never again once the server knows it", async () => {
    const { remote, puts, commits } = createFakeRemote()
    const uploaded = new Map<string, Uint8Array>()
    const doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])

    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, uploaded),
    })

    await sync.flush()
    expect(puts).toEqual(["https://r2.test/hash-a"])
    expect(commits).toHaveLength(1)
    expect(commits[0].uploaded.map((b) => b.hash)).toEqual(["hash-a"])

    // Same document, no new tiles: dedup means no PUT and no wasted upload.
    await sync.flush()
    expect(puts).toEqual(["https://r2.test/hash-a"])
    expect(commits).toHaveLength(2)
    expect(commits[1].uploaded).toEqual([])

    expect(sync.metrics()).toEqual({ putCount: 1, mutationCount: 2 })
  })

  test("a duplicate tile elsewhere in the same document costs one upload, not two", async () => {
    const { remote, puts } = createFakeRemote()
    const uploaded = new Map<string, Uint8Array>()
    const doc = surfaces([
      { surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" },
      { surfaceId: "layer-1", x: 1, y: 0, hash: "hash-a" },
      { surfaceId: "layer-2", x: 0, y: 0, hash: "hash-a" },
    ])

    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, uploaded),
    })

    await sync.flush()
    expect(puts).toEqual(["https://r2.test/hash-a"])
  })

  test("overlapping flushes coalesce into one run, and a commit mid-flush is picked up by the retry loop", async () => {
    const { remote, commits } = createFakeRemote()
    let doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    let flushCalls = 0
    const originalCommit = remote.commitFlush.bind(remote)
    remote.commitFlush = async (payload) => {
      flushCalls++
      if (flushCalls === 1) {
        // A stroke lands while the first flush is still in flight.
        doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-b" }])
      }
      await originalCommit(payload)
    }

    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut([], new Map()),
    })

    const first = sync.flush()
    const second = sync.flush()
    await Promise.all([first, second])

    expect(commits.map((c) => c.uploaded.map((b) => b.hash))).toEqual([
      ["hash-a"],
      ["hash-b"],
    ])
  })

  test("retrying a flush after a dropped commit does not duplicate the upload", async () => {
    const { remote, puts, commits } = createFakeRemote()
    const uploaded = new Map<string, Uint8Array>()
    const doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])

    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, uploaded),
    })

    await sync.flush()
    // Simulate the client retrying because it never saw the commit response.
    await sync.flush()

    expect(puts).toEqual(["https://r2.test/hash-a"])
    expect(commits[1].uploaded).toEqual([])
  })

  test("an empty document still commits its structure", async () => {
    const { remote, puts, commits } = createFakeRemote()
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut(puts, new Map()),
    })

    await sync.flush()
    expect(puts).toEqual([])
    expect(commits).toHaveLength(1)
  })
})

describe("status", () => {
  test("failed uploads retry with exponential backoff before reporting success", async () => {
    const { remote } = createFakeRemote()
    const doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    const delays: number[] = []
    let attempts = 0
    const errors: unknown[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: async () => {
        attempts++
        if (attempts < 3) throw new Error("temporary outage")
      },
      retry: {
        attempts: 3,
        baseDelayMs: 25,
        sleep: async (delay) => void delays.push(delay),
      },
      onError: (error) => errors.push(error),
    })

    await sync.flush()

    expect(attempts).toBe(3)
    expect(delays).toEqual([25, 50])
    expect(errors).toEqual([])
    expect(sync.status()).toBe("fully-synced")
  })

  test("an upload that exhausts automatic retries is reported once", async () => {
    const { remote } = createFakeRemote()
    const doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    let attempts = 0
    const errors: unknown[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: async () => {
        attempts++
        throw new Error("offline")
      },
      retry: { attempts: 3, baseDelayMs: 0, sleep: async () => {} },
      onError: (error) => errors.push(error),
    })

    await sync.flush()

    expect(attempts).toBe(3)
    expect(errors).toHaveLength(1)
    expect(String(errors[0])).toContain("3 attempts")
    expect(sync.status()).toBe("failed")
  })

  test("is saved-locally until a flush actually commits, syncing while one is in flight, then fully-synced", async () => {
    const { remote } = createFakeRemote()
    let doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    const originalCommit = remote.commitFlush.bind(remote)
    let releaseCommit = () => {}
    const gate = new Promise<void>((resolve) => {
      releaseCommit = resolve
    })
    remote.commitFlush = async (payload) => {
      await gate
      await originalCommit(payload)
    }

    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut([], new Map()),
    })

    expect(sync.status()).toBe("saved-locally")
    const flushed = sync.flush()
    // Let the queued microtasks (missingHashes, presignUploads, the PUT) run
    // up to the point where commitFlush is blocked on the gate.
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    expect(sync.status()).toBe("syncing")
    releaseCommit()
    await flushed
    expect(sync.status()).toBe("fully-synced")

    // A fresh stroke changes what the last flush uploaded, so the indicator
    // must not keep claiming everything is synced.
    doc = surfaces([
      { surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" },
      { surfaceId: "layer-1", x: 1, y: 0, hash: "hash-b" },
    ])
    expect(sync.status()).toBe("saved-locally")
  })

  test("a flush that fails says so until one lands, whatever is painted since", async () => {
    const { remote } = createFakeRemote()
    let doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    const commitFlush = remote.commitFlush
    remote.commitFlush = async () => {
      throw new Error("network outage")
    }

    const errors: unknown[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut([], new Map()),
      onError: (error) => errors.push(error),
    })

    await sync.flush()
    expect(errors).toHaveLength(1)
    expect(sync.status()).toBe("failed")
    doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-b" }])
    expect(sync.status()).toBe("failed")

    remote.commitFlush = commitFlush
    await sync.flush()
    expect(sync.status()).toBe("fully-synced")
    doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-c" }])
    expect(sync.status()).toBe("saved-locally")
  })

  test("a flush asked for while one is failing is tried, and says how it went", async () => {
    const { remote } = createFakeRemote()
    const commitFlush = remote.commitFlush
    let cutOff = () => {}
    remote.commitFlush = () =>
      new Promise((_, reject) => {
        cutOff = () => reject(new Error("network outage"))
      })
    const errors: unknown[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      onError: (error) => errors.push(error),
    })

    const first = sync.flush()
    await new Promise((resolve) => setTimeout(resolve, 0))
    // The connection is back, and asks for a flush, before the one it took
    // down has given up.
    remote.commitFlush = commitFlush
    const second = sync.flush()
    cutOff()
    await Promise.all([first, second])
    expect(sync.status()).toBe("fully-synced")
    expect(errors).toEqual([])
  })

  test("a flush cut off by the connection has not failed, only not gone yet", async () => {
    const { remote } = createFakeRemote()
    remote.commitFlush = async () => {
      throw new Error("network outage")
    }
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      connected: () => false,
    })

    await sync.flush()
    expect(sync.status()).toBe("saved-locally")
  })

  test("a document read whole from the cloud is synced until it changes", async () => {
    const { remote } = createFakeRemote()
    let doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-a" }])
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: doc }),
      tiles: async (hash) => texelsFor(hash),
    })

    sync.seedSynced()
    expect(sync.status()).toBe("fully-synced")
    doc = surfaces([{ surfaceId: "layer-1", x: 0, y: 0, hash: "hash-b" }])
    expect(sync.status()).toBe("saved-locally")
  })

  test("counts the changes no flush has delivered", async () => {
    const { remote } = createFakeRemote()
    const commit = remote.commitFlush.bind(remote)
    let fail = true
    let releaseCommit = () => {}
    let gate = Promise.resolve()
    remote.commitFlush = async (payload) => {
      await gate
      if (fail) throw new Error("outage")
      await commit(payload)
    }
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      connected: () => false,
    })

    expect(sync.unsentChanges()).toBe(0)
    sync.noteChange()
    sync.noteChange()
    expect(sync.unsentChanges()).toBe(2)
    await sync.flush()
    expect(sync.unsentChanges()).toBe(2)

    // What is made while a flush is out did not go with it.
    fail = false
    gate = new Promise<void>((resolve) => (releaseCommit = resolve))
    const flushed = sync.flush()
    sync.noteChange()
    releaseCommit()
    await flushed
    expect(sync.unsentChanges()).toBe(1)
  })
})

describe("a flush before a restore", () => {
  const syncOf = (remote: RemoteIndex, more: object = {}) =>
    createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut([], new Map()),
      ...more,
    })

  test("goes though nothing has changed, and is marked for what it is", async () => {
    const { remote, commits } = createFakeRemote()
    const sync = syncOf(remote)
    await sync.flush()
    await sync.flushBeforeRestore()
    await sync.flush()
    expect(commits.map((commit) => commit.beforeRestore)).toEqual([
      undefined,
      true,
    ])
    expect(sync.status()).toBe("fully-synced")
  })

  test("fails aloud, as then there is nothing to come back to", async () => {
    const { remote } = createFakeRemote()
    remote.commitFlush = async () => {
      throw new Error("network outage")
    }
    const sync = syncOf(remote)
    await expect(sync.flushBeforeRestore()).rejects.toThrow("network outage")
    expect(sync.status()).not.toBe("syncing")
  })
})

describe("the picture of a restore point", () => {
  test("goes to the point its flush made, and never fails the flush", async () => {
    const { remote } = createFakeRemote()
    const commitFlush = remote.commitFlush
    remote.commitFlush = async (payload) => {
      await commitFlush(payload)
      return 1234
    }
    const pictures: [number[], number][] = []
    remote.commitVersionPicture = async (picture, at) => {
      pictures.push([[...picture], at])
      throw new Error("not deployed yet")
    }
    const errors: unknown[] = []
    const sync = createCloudSync({
      remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces: [] }),
      tiles: async (hash) => texelsFor(hash),
      put: fakePut([], new Map()),
      preview: async () => ({ preview: new Uint8Array([7]) }),
      picture: async (preview) => new Uint8Array([...preview, 8]),
      onError: (error) => errors.push(error),
    })
    await sync.flush()
    expect(pictures).toEqual([[[7, 8], 1234]])
    expect(sync.status()).toBe("fully-synced")
    expect(errors).toHaveLength(1)
  })
})

describe("restore points", () => {
  /** Two tiles: one this device already holds, one it has to fetch. */
  function versionTiles() {
    const held = new Map([["hash-local", new Uint16Array(4).fill(7)]])
    const local = {
      async readTile(hash: string) {
        return held.get(hash) ?? null
      },
    }
    return { held, local }
  }

  test("a tile the device already holds is never downloaded", async () => {
    const { remote } = createFakeRemote()
    const { local } = versionTiles()
    const downloads: string[] = []

    const texels = await loadVersionTiles({
      remote,
      local,
      hashes: ["hash-local"],
      get: async (url) => {
        downloads.push(url)
        return new Uint8Array()
      },
    })

    expect(downloads).toEqual([])
    expect(texels.get("hash-local")).toEqual(new Uint16Array(4).fill(7))
  })

  test("only the tiles the device lacks are fetched, each once", async () => {
    const { remote } = createFakeRemote()
    const { local } = versionTiles()
    const downloads: string[] = []
    const absent = await encodeTile(new Uint16Array(4).fill(9))

    const texels = await loadVersionTiles({
      remote,
      local,
      // The same absent tile named twice, as a wash across two coordinates is.
      hashes: ["hash-local", "hash-absent", "hash-absent"],
      get: async (url) => {
        downloads.push(url)
        return absent
      },
    })

    expect(downloads).toEqual(["https://r2.test/hash-absent"])
    expect(texels.get("hash-absent")).toEqual(new Uint16Array(4).fill(9))
    expect(texels.size).toBe(2)
  })
})

describe("the originals placed images keep", () => {
  test("go up once and are not sent again", async () => {
    // Content-addressed like a tile, and sharing the tile ledger, so a
    // photograph uploads on the flush that placed it and never after — which
    // is what keeps a document that carries its originals cheap to sync.
    const { remote, puts, commits } = createFakeRemote()
    const asset = {
      id: "asset-1",
      mime: "image/jpeg",
      width: 100,
      height: 50,
    }
    const sync = createCloudSync({
      remote,
      snapshot: () => ({
        structure: STRUCTURE,
        surfaces: [],
        assets: [asset],
      }),
      tiles: async (hash) => texelsFor(hash),
      assets: async () => new Uint8Array([255, 216, 255]),
      put: fakePut(puts, new Map()),
    })

    await sync.flush()
    expect(puts).toEqual(["https://r2.test/assets/asset-1"])
    expect(commits[0].uploaded).toEqual([{ hash: "asset-1", size: 3 }])

    await sync.flush()
    expect(puts).toHaveLength(1)
  })
})

describe("the larger picture of a shared painting", () => {
  const SMALL = new Uint8Array([1])
  const LARGE = new Uint8Array([2])
  const LINKED = { url: "https://r2.test/large.png", key: "large-key" }
  const PAINTED = [{ surfaceId: "a", tiles: [{ x: 0, y: 0, hash: "one" }] }]

  /** A sync of one tile, on a fake account that may hold a link to it. */
  function setup({ linked }: { linked: boolean }) {
    const fake = createFakeRemote()
    const committed: (string | undefined)[] = []
    const alone: [string, number][] = []
    const encoded = { count: 0 }
    const drawn = { count: 0 }
    const rows = [{ surfaceId: "a", x: 0, y: 0, hash: "one" }]
    let surfaces = PAINTED
    fake.remote.presignPreviewUpload = async () => ({
      url: "https://r2.test/preview.png",
      key: "preview-key",
      ...(linked ? { shared: LINKED } : {}),
    })
    fake.remote.commitPreview = async (_key, _at, sharedKey) => {
      committed.push(sharedKey)
    }
    fake.remote.documentMeta = async () => ({
      width: 4096,
      height: 4096,
      structure: STRUCTURE,
      updatedAt: 1,
      previewVersion: 3,
    })
    fake.remote.tileIndex = async () => rows
    fake.remote.presignSharedPictureUpload = async () =>
      linked ? LINKED : null
    fake.remote.commitSharedPicture = async (key, version) => {
      alone.push([key, version])
    }
    const errors: unknown[] = []
    const put = fakePut(fake.puts, fake.uploaded)
    const failing = new Set<string>()
    const sync = createCloudSync({
      remote: fake.remote,
      snapshot: () => ({ structure: STRUCTURE, surfaces }),
      tiles: async (hash) => texelsFor(hash),
      preview: async () => {
        drawn.count++
        return {
          preview: SMALL,
          shared: async () => {
            encoded.count++
            return LARGE
          },
        }
      },
      put: async (url, bytes) => {
        if (failing.has(url)) throw new Error("Refused.")
        await put(url, bytes)
      },
      onError: (error) => errors.push(error),
      retry: { attempts: 1 },
    })
    return {
      ...fake,
      sync,
      committed,
      alone,
      encoded,
      drawn,
      errors,
      failing,
      paint: (hash: string) => {
        surfaces = [{ surfaceId: "a", tiles: [{ x: 0, y: 0, hash }] }]
      },
      paintedElsewhere: () => {
        rows[0]!.hash = "theirs"
      },
    }
  }

  test("goes up with the preview of a shared painting", async () => {
    const { sync, uploaded, committed } = setup({ linked: true })

    await sync.flush()

    expect(uploaded.get(LINKED.url)).toEqual(LARGE)
    expect(committed).toEqual(["large-key"])
  })

  test("costs a painting that is not shared nothing", async () => {
    const { sync, puts, committed, encoded, drawn } = setup({ linked: false })

    await sync.flush()

    expect(encoded.count).toBe(0)
    expect(drawn.count).toBe(1)
    expect(puts.filter((url) => url.includes("png"))).toEqual([
      "https://r2.test/preview.png",
    ])
    expect(committed).toEqual([undefined])
  })

  test("failing to upload leaves the flush done, on its preview", async () => {
    const { sync, failing, committed, errors } = setup({ linked: true })
    failing.add(LINKED.url)

    await sync.flush()

    expect(committed).toEqual([undefined])
    expect(errors).toHaveLength(1)
    expect(sync.status()).toBe("fully-synced")
  })

  test("is sent alone where there is nothing to flush", async () => {
    const { sync, uploaded, alone, commits } = setup({ linked: true })
    sync.seedSynced()

    await Promise.all([sync.sendSharedPicture(), sync.sendSharedPicture()])

    expect(uploaded.get(LINKED.url)).toEqual(LARGE)
    expect(alone).toEqual([["large-key", 3]])
    expect(commits).toEqual([])
  })

  test("is left to the next flush where this device is ahead", async () => {
    const { sync, paint, drawn, alone } = setup({ linked: true })
    sync.seedSynced()
    paint("two")

    await sync.sendSharedPicture()

    expect(drawn.count).toBe(0)
    expect(alone).toEqual([])
  })

  test("is not sent from a device the painting has moved on from", async () => {
    const { sync, paintedElsewhere, drawn, alone } = setup({ linked: true })
    sync.seedSynced()
    paintedElsewhere()

    await sync.sendSharedPicture()

    expect(drawn.count).toBe(0)
    expect(alone).toEqual([])
  })

  test("is not sent once the link has gone", async () => {
    const { sync, uploaded, alone } = setup({ linked: false })
    sync.seedSynced()

    await sync.sendSharedPicture()

    expect(uploaded.has(LINKED.url)).toBe(false)
    expect(alone).toEqual([])
  })
})
