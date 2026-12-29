import type { ConvexReactClient } from "convex/react"

import type { RemoteIndex } from "@/engine"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"

/** The cloud-sync `RemoteIndex` seam, wired to this document's Convex rows. */
export function createConvexRemoteIndex(
  client: ConvexReactClient,
  documentId: Id<"documents">
): RemoteIndex {
  return {
    missingHashes: (hashes) =>
      client.query(api.tiles.missingHashes, { hashes: [...hashes] }),
    presignUploads: (hashes) =>
      client.action(api.tilesActions.presignUploads, {
        documentId,
        hashes: [...hashes],
      }),
    presignAssetUploads: (ids) =>
      client.action(api.tilesActions.presignAssetUploads, {
        documentId,
        ids: [...ids],
      }),
    presignAssetDownloads: (ids) =>
      client.action(api.tilesActions.presignAssetDownloads, {
        documentId,
        ids: [...ids],
      }),
    presignPreviewUpload: () =>
      client.action(api.tilesActions.presignImmutablePreviewUpload, {
        documentId,
      }),
    commitPreview: (key, flushUpdatedAt, sharedKey) =>
      client.mutation(api.tiles.commitPreview, {
        documentId,
        key,
        flushUpdatedAt,
        // Named only where a slot was given for it: a backend without one
        // takes no such argument.
        ...(sharedKey ? { sharedKey } : {}),
      }),
    presignSharedPictureUpload: () =>
      client.action(api.tilesActions.presignSharedPictureUpload, {
        documentId,
      }),
    commitSharedPicture: async (key, previewVersion) => {
      await client.mutation(api.tiles.commitSharedPicture, {
        documentId,
        key,
        previewVersion,
      })
    },
    commitFlush: async (payload) => {
      return await client.mutation(api.tiles.commitFlush, {
        documentId,
        tiles: [...payload.tiles],
        removed: [...payload.removed],
        uploaded: [...payload.uploaded],
        structure: payload.structure,
        metrics: payload.metrics,
        // Named only where it is so: a backend not yet deployed with it takes
        // every other flush as before.
        ...(payload.beforeRestore ? { beforeRestore: true } : {}),
      })
    },
    commitVersionPicture: async (picture, flushUpdatedAt) => {
      await client.mutation(api.versions.picture, {
        documentId,
        createdAt: flushUpdatedAt,
        picture: new Uint8Array(picture).buffer,
      })
    },
    documentMeta: async () => {
      const document = await client.query(api.documents.get, { documentId })
      return {
        width: document.width,
        height: document.height,
        name: document.name,
        structure: document.structure ?? null,
        updatedAt: document.updatedAt,
        previewVersion: document.previewVersion,
      }
    },
    tileIndex: () => client.query(api.tiles.forDocument, { documentId }),
    listVersions: () => client.query(api.versions.list, { documentId }),
    versionSnapshot: async (versionId) => {
      const version = await client.query(api.versions.get, {
        versionId: versionId as Id<"versions">,
      })
      return { structure: version.structure, tiles: version.tiles }
    },
    presignDownloads: (hashes) =>
      client.action(api.tilesActions.presignDownloads, {
        documentId,
        hashes: [...hashes],
      }),
  }
}
