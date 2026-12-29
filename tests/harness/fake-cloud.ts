import type { RemoteIndex } from "../../engine"
import type { DocumentStructure } from "../../engine/doc/structure"
import { encodeTile } from "../../engine/store/tile-codec"
import { prunableVersions } from "../../convex/lib/retention"

/**
 * The cloud the harness pages sync to: Convex and R2 kept in memory, so sync
 * and restore points can be tested with no account and no network.
 */

type FakeTileRow = { surfaceId: string; x: number; y: number; hash: string }

/** What a test drives beyond the plain `RemoteIndex` seam the engine sees. */
export type FakeCloud = {
  remote: RemoteIndex
  /**
   * A flush after this throws, as a brief network outage would; `landing`
   * more of them get through first.
   */
  setFailing(failing: boolean, landing?: number): void
  /** The document cannot be asked about, as with no connection to it. */
  setUnreachable(unreachable: boolean): void
  /** Holds every flush's index commit this long, as a slow network would. */
  setCommitDelay(ms: number): void
  /**
   * While held, a restore point being opened waits, as on a slow network;
   * letting go answers every one that waited.
   */
  setHoldingVersions(holding: boolean): void
  /** Drops every restore point, so one already listed can no longer be opened. */
  dropVersions(): void
  /**
   * Lands a tile straight in the cloud, bypassing this engine entirely — the
   * shape of a flush a different device made while this one was closed.
   */
  injectRemoteTile(
    surfaceId: string,
    x: number,
    y: number,
    texels: number[]
  ): Promise<void>
  /** Backdates every restore point, standing in for a passing day or week. */
  ageVersions(byMs: number): void
  /** How many previews have been committed, as `previewVersion` counts them. */
  previewVersion(): number | undefined
  /** Whether a link names the painting, as `convex/shareLinks.ts` asks. */
  setShared(shared: boolean): void
  /** The larger picture a link serves, or undefined with only the preview. */
  sharedPicture(): Uint8Array | undefined
}

// Presigned uploads and downloads are real `fetch` PUTs and GETs in
// production (`engine/store/cloud-sync.ts`'s `fetchPut`/`fetchGet`), and the
// engine mints no override for tests to slot another transport in. Rather
// than fork that path, one URL scheme is taught to this page's own `fetch` —
// everything else still goes to the network exactly as before.
const fakeCloudBlobs = new Map<string, Uint8Array>()
const FAKE_SCHEME = "fake-cloud:"
const nativeFetch = window.fetch.bind(window)
window.fetch = (async (
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> => {
  const url = typeof input === "string" ? input : (input as Request).url
  if (!url.startsWith(FAKE_SCHEME)) return nativeFetch(input, init)
  const hash = url.slice(FAKE_SCHEME.length)
  if ((init?.method ?? "GET") === "PUT") {
    const bytes = new Uint8Array(
      await new Response(init!.body as BodyInit).arrayBuffer()
    )
    fakeCloudBlobs.set(hash, bytes)
    return new Response(null, { status: 200 })
  }
  const bytes = fakeCloudBlobs.get(hash)
  return bytes
    ? new Response(bytes as BodyInit, { status: 200 })
    : new Response(null, { status: 404 })
}) as typeof fetch

/** A `RemoteIndex` backed by memory instead of Convex/R2. */
export function createFakeCloud(size: {
  width: number
  height: number
}): FakeCloud {
  let failing = false
  let unreachable = false
  let landing = 0
  let commitDelayMs = 0
  let released = Promise.resolve()
  let release = () => {}
  let structure: DocumentStructure | null = null
  let updatedAt = 0
  let previewVersion: number | undefined
  let shared = false
  let sharedKey: string | undefined
  let sharedUploads = 0
  const sharedSlot = () => {
    const key = `shared-${++sharedUploads}`
    return { url: `${FAKE_SCHEME}${key}`, key }
  }
  const tiles: FakeTileRow[] = []
  const knownHashes = new Set<string>()
  // Restore points, as `convex/versions.ts` keeps them: the flush's own tile
  // set, thinned by the same retention rule the backend applies (§9.4).
  const versions: {
    id: string
    createdAt: number
    structure: DocumentStructure
    tiles: FakeTileRow[]
    beforeRestore?: boolean
    picture?: ArrayBuffer
  }[] = []

  const findRow = (surfaceId: string, x: number, y: number) =>
    tiles.find((t) => t.surfaceId === surfaceId && t.x === x && t.y === y)

  const remote: RemoteIndex = {
    async missingHashes(hashes) {
      return hashes.filter((hash) => !knownHashes.has(hash))
    },
    async presignUploads(hashes) {
      return hashes.map((hash) => ({ hash, url: `${FAKE_SCHEME}${hash}` }))
    },
    async presignDownloads(hashes) {
      return hashes.map((hash) => ({ hash, url: `${FAKE_SCHEME}${hash}` }))
    },
    // The originals placed images keep travel the same way their tiles do.
    async presignAssetUploads(ids) {
      return ids.map((id) => ({ id, url: `${FAKE_SCHEME}${id}` }))
    },
    async presignAssetDownloads(ids) {
      return ids.map((id) => ({ id, url: `${FAKE_SCHEME}${id}` }))
    },
    async commitFlush(payload) {
      if (commitDelayMs > 0)
        await new Promise((resolve) => setTimeout(resolve, commitDelayMs))
      if (failing && landing-- <= 0)
        throw new Error("Simulated network outage.")
      for (const tile of payload.tiles) {
        const existing = findRow(tile.surfaceId, tile.x, tile.y)
        if (existing) existing.hash = tile.hash
        else tiles.push({ ...tile })
      }
      // As `convex/tiles.ts` does: only the slots the flush names as removed.
      for (const slot of payload.removed) {
        const row = findRow(slot.surfaceId, slot.x, slot.y)
        if (row) tiles.splice(tiles.indexOf(row), 1)
      }
      for (const blob of payload.uploaded) knownHashes.add(blob.hash)
      structure = payload.structure
      // No two flushes of a document have the same time, as in Convex.
      const now = Math.max(Date.now(), updatedAt + 1)
      updatedAt = now
      versions.push({
        id: `version-${versions.length}-${crypto.randomUUID()}`,
        createdAt: now,
        structure: payload.structure,
        tiles: payload.tiles.map((tile) => ({ ...tile })),
        beforeRestore: payload.beforeRestore,
      })
      for (const stale of prunableVersions(versions, now))
        versions.splice(versions.indexOf(stale), 1)
      return updatedAt
    },
    async commitVersionPicture(picture, flushUpdatedAt) {
      const version = versions.find((each) => each.createdAt === flushUpdatedAt)
      if (version) version.picture = new Uint8Array(picture).buffer
    },
    // The library's preview, uploaded after the flush that it pictures.
    async presignPreviewUpload() {
      return {
        url: `${FAKE_SCHEME}preview`,
        key: "preview",
        ...(shared ? { shared: sharedSlot() } : {}),
      }
    },
    async commitPreview(_key, _flushUpdatedAt, larger) {
      previewVersion = (previewVersion ?? 0) + 1
      sharedKey = larger
    },
    async presignSharedPictureUpload() {
      return shared ? sharedSlot() : null
    },
    async commitSharedPicture(key, version) {
      if (version === previewVersion) sharedKey = key
    },
    async documentMeta() {
      if (unreachable) throw new Error("Simulated network outage.")
      return { ...size, structure, updatedAt, previewVersion }
    },
    async tileIndex() {
      return tiles.map((tile) => ({ ...tile }))
    },
    async listVersions() {
      return [...versions]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ id, createdAt, beforeRestore, picture }) => ({
          id,
          createdAt,
          beforeRestore,
          picture,
        }))
    },
    async versionSnapshot(versionId) {
      await released
      const version = versions.find((candidate) => candidate.id === versionId)
      if (!version) throw new Error("That restore point is gone.")
      return { structure: version.structure, tiles: version.tiles }
    },
  }

  return {
    remote,
    setFailing: (value, after = 0) => {
      failing = value
      landing = after
    },
    setUnreachable: (value) => {
      unreachable = value
    },
    setCommitDelay: (ms) => {
      commitDelayMs = ms
    },
    setHoldingVersions(holding) {
      release()
      if (holding) released = new Promise((resolve) => (release = resolve))
    },
    dropVersions() {
      versions.length = 0
    },
    previewVersion: () => previewVersion,
    setShared: (value) => {
      shared = value
    },
    sharedPicture: () =>
      sharedKey === undefined ? undefined : fakeCloudBlobs.get(sharedKey),
    ageVersions(byMs: number) {
      for (const version of versions) version.createdAt -= byMs
    },
    async injectRemoteTile(surfaceId, x, y, texels) {
      const hash = `external-${surfaceId}-${x}-${y}-${crypto.randomUUID()}`
      fakeCloudBlobs.set(hash, await encodeTile(new Uint16Array(texels)))
      knownHashes.add(hash)
      const existing = findRow(surfaceId, x, y)
      if (existing) existing.hash = hash
      else tiles.push({ surfaceId, x, y, hash })
      // Strictly after the real flush that set `structure`, and after any
      // clock this same tick's `Date.now()` calls could return.
      updatedAt = Date.now() + 1
    },
  }
}
