import type { RemoteIndex } from "../../../engine/store/cloud-sync"
import type { DocumentStructure } from "../../../engine/doc/structure"

/** A minimal cloud: a hash→bytes store plus a per-document tile index and metadata, mirroring what Convex + R2 hold together. */
export function createFakeCloud() {
  const blobs = new Map<string, Uint8Array>()
  const tiles: { surfaceId: string; x: number; y: number; hash: string }[] = []
  let structure: DocumentStructure | null = null
  const size = { width: 512, height: 256 }

  const remote: RemoteIndex = {
    async missingHashes(hashes) {
      return hashes.filter((hash) => !blobs.has(hash))
    },
    async presignUploads(hashes) {
      return hashes.map((hash) => ({ hash, url: `put:${hash}` }))
    },
    async listVersions() {
      return []
    },
    async versionSnapshot() {
      throw new Error("This fake keeps no restore points.")
    },
    async presignDownloads(hashes) {
      return hashes.map((hash) => ({ hash, url: `get:${hash}` }))
    },
    async presignAssetUploads(ids) {
      return ids.map((id) => ({ id, url: `put:${id}` }))
    },
    async presignAssetDownloads(ids) {
      return ids.map((id) => ({ id, url: `get:${id}` }))
    },
    async commitFlush(payload) {
      for (const tile of payload.tiles) {
        const existing = tiles.find(
          (t) =>
            t.surfaceId === tile.surfaceId && t.x === tile.x && t.y === tile.y
        )
        if (existing) existing.hash = tile.hash
        else tiles.push({ ...tile })
      }
      structure = payload.structure
    },
    async documentMeta() {
      return { ...size, structure, updatedAt: 0 }
    },
    async tileIndex() {
      return tiles
    },
  }

  const put = async (url: string, bytes: Uint8Array) => {
    blobs.set(url.slice(4), bytes)
  }
  const get = async (url: string) => {
    const bytes = blobs.get(url.slice(4))
    if (!bytes) throw new Error(`no such object: ${url}`)
    return bytes
  }

  return { remote, put, get }
}
