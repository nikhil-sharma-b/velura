import {
  structureAssets,
  type DocumentStructure,
  type NodeStructure,
} from "@/engine/doc/structure"
import type { ImageAssetRef } from "@/engine/doc/image-source"
import type { BlobStore } from "@/engine/store/blob-store"
import { isAnonymousDocumentId } from "@/lib/anonymous-document-id"
import {
  createCloudSync,
  type RemoteIndex,
  type UploadRetryOptions,
} from "@/engine/store/cloud-sync"
import {
  createDocumentStore,
  type DocumentManifest,
  type DocumentStore,
} from "@/engine/store/document-store"

export interface AnonymousMigrationRemote {
  /** Idempotently claims this local identity for the signed-in account. */
  claimDocument(source: DocumentManifest): Promise<string>
  forDocument(documentId: string): RemoteIndex
}

export type AnonymousMigrationResult = Readonly<{
  migrated: number
  remaining: number
}>

/**
 * The originals a painting's placed images name (06): those this device can
 * send, and the layers whose original nobody has, gone from here and never on
 * the account either.
 */
async function originalsOf(
  structure: DocumentStructure,
  local: DocumentStore,
  remote: RemoteIndex
) {
  const held: ImageAssetRef[] = []
  const gone = new Set<string>()
  for (const asset of structureAssets(structure))
    if (await local.readAsset(asset.id)) held.push(asset)
    else gone.add(asset.id)
  const lost = new Set(
    gone.size > 0 ? await remote.missingHashes([...gone]) : []
  )
  const named = (nodes: readonly NodeStructure[]): string[] =>
    nodes.flatMap((node) => [
      ...(node.placed && lost.has(node.placed.asset.id) ? [node.name] : []),
      ...named(node.children ?? []),
    ])
  return { held, without: named(structure.layers) }
}

/**
 * Moves every anonymous manifest into the current account through the normal
 * cloud-sync path. A failed document stays local and can be retried; a
 * successful one loses only its manifest after the server has committed the
 * complete layer tree and tile index. Tile blobs remain as the local cache.
 */
export async function migrateAnonymousDocuments(options: {
  blobs: BlobStore
  remote: AnonymousMigrationRemote
  put?: (url: string, bytes: Uint8Array, contentType?: string) => Promise<void>
  /** Override for deterministic tests; production uses bounded backoff. */
  retry?: UploadRetryOptions
  /** Retires browser identity after confirmation, before local deletion. */
  onConfirmed?: (manifest: DocumentManifest) => void | Promise<void>
  /** The one to move before the others, by its id on this device. */
  first?: string
  /** All there is to move, the newest first, before any of it goes. */
  onFound?: (manifests: readonly DocumentManifest[]) => void
  /** A picture of one, a PNG, where this device can draw it. */
  picture?: (manifest: DocumentManifest) => Promise<Uint8Array | undefined>
  /** Its picture is on its way to the account under this id. */
  onPreview?: (
    documentId: string,
    preview: { bytes: Uint8Array; committed: Promise<number | undefined> }
  ) => void
  /** It has not moved, and stays on this device. */
  onFailed?: (manifest: DocumentManifest) => void
  /**
   * It has moved, and this is its id on the account. All of it has, but for
   * the originals of the layers named in `without`, which were not on this
   * device to send.
   */
  onMoved?: (
    manifest: DocumentManifest,
    documentId: string,
    without: readonly string[]
  ) => void
}): Promise<AnonymousMigrationResult> {
  const local = createDocumentStore(options.blobs)
  const found = (await local.list()).filter((document) =>
    isAnonymousDocumentId(document.id)
  )
  options.onFound?.(found.toSorted((a, b) => b.updatedAt - a.updatedAt))
  // The oldest goes first, so the library, which is newest edit first, has
  // them in the order they were painted in once they are all there.
  const manifests = found.toSorted(
    (a, b) =>
      Number(b.id === options.first) - Number(a.id === options.first) ||
      a.updatedAt - b.updatedAt
  )
  let migrated = 0

  for (const manifest of manifests) {
    try {
      const documentId = await options.remote.claimDocument(manifest)
      let failure: unknown
      // A drawing moves with or without its picture.
      const picture = await options.picture?.(manifest).catch(() => undefined)
      const remote = options.remote.forDocument(documentId)
      const originals = await originalsOf(manifest.structure, local, remote)
      const sync = createCloudSync({
        remote,
        snapshot: () => ({
          structure: manifest.structure,
          surfaces: manifest.surfaces,
          // Only what can be sent: the painting moves without the rest.
          assets: originals.held,
        }),
        tiles: async (hash) => {
          const tile = await local.readTile(hash)
          if (!tile) throw new Error(`Local tile ${hash} is missing.`)
          return tile
        },
        assets: async (id) => {
          const original = await local.readAsset(id)
          if (!original) throw new Error(`Local image ${id} is missing.`)
          return original
        },
        ...(options.put ? { put: options.put } : {}),
        ...(picture ? { preview: async () => ({ preview: picture }) } : {}),
        onPreview: (preview) => options.onPreview?.(documentId, preview),
        retry: options.retry,
        onError: (error) => {
          failure = error
        },
      })
      await sync.flush()
      if (failure !== undefined || sync.status() !== "fully-synced") {
        throw failure ?? new Error("Anonymous document did not finish syncing.")
      }
      await options.onConfirmed?.(manifest)
      if (await local.removeIfUnchanged(manifest)) {
        migrated++
        options.onMoved?.(manifest, documentId, originals.without)
      } else options.onFailed?.(manifest)
    } catch {
      // One damaged or temporarily offline document must not prevent the rest
      // from reaching the account. Its manifest is the durable retry marker.
      options.onFailed?.(manifest)
    }
  }

  return { migrated, remaining: manifests.length - migrated }
}
