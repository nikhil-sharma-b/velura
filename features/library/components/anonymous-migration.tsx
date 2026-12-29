"use client"

import { useConvex } from "convex/react"
import { useEffect, useRef } from "react"

import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { DEFAULT_DOCUMENT_NAME } from "@/convex/lib/documents"
import { createLocalBlobStore } from "@/engine/store/blob-store"
import { carryBrushes } from "@/features/library/lib/carry-brushes"
import {
  arrived,
  carryingFailed,
  showCarriedPicture,
  startCarrying,
} from "@/features/library/lib/carrying"
import { createConvexRemoteIndex } from "@/features/library/lib/convex-remote-index"
import { recordLocalPreview } from "@/features/library/lib/preview-cache"
import { renderDrawing } from "@/features/library/lib/render-drawing"
import { createLocalPalettes } from "@/features/color/lib/local-palette-store"
import { migrateLocalPalettes } from "@/features/color/lib/palette-migration"
import { migrateAnonymousDocuments } from "@/features/studio/lib/anonymous-migration"
import { resetAnonymousDocumentId } from "@/features/studio/lib/anonymous-document"
import { SIGNED_IN_TOAST, toast } from "@/lib/toast"

/**
 * The drawings being moved, if any are: once for the tab, however often the
 * library is come back to meanwhile. A second go would find each one gone as
 * the first removes it, and call it left behind.
 */
let moving: Promise<Readonly<{ migrated: number; remaining: number }>> | null =
  null

/** Says how the move of one kind of work went, once it is over. */
async function report(
  move: Promise<Readonly<{ migrated: number; remaining: number }>>,
  /** One error a kind: a second try says it again in the same place. */
  id: string,
  say: { moved(count: number): string; left: string; unread: string }
) {
  try {
    const { migrated, remaining } = await move
    // What has happened since takes the welcome's place (13r, 13s).
    if (migrated > 0 || remaining > 0) toast.dismiss(SIGNED_IN_TOAST)
    if (migrated > 0) toast.success(say.moved(migrated))
    if (remaining > 0) toast.error(say.left, { id })
    else toast.dismiss(id)
  } catch {
    toast.error(say.unread, { id })
  }
}

/**
 * A painting that moved without a placed image's original, which was not on
 * this device to send. It cannot be had back, so it stays until dismissed.
 */
function sayWithoutOriginals(
  id: string,
  painting: string,
  layers: readonly string[]
) {
  const lost =
    layers.length === 1
      ? `the original of ${layers[0]}, so that photo can’t be resized`
      : `the originals of ${layers.length} photos, so they can’t be resized`
  toast.error(`“${painting}” moved without ${lost}.`, {
    id: `carry-original-${id}`,
  })
}

/** Runs once after authentication; local manifests themselves are retry state. */
export function AnonymousMigration({
  first,
  onFirst,
}: {
  /** The painting to move before any other, by its id on this device. */
  first?: string
  /**
   * That painting is on the account, under this id. Without one it is not,
   * and by then there is nothing left on its way.
   */
  onFirst?(documentId?: string): void
}) {
  const convex = useConvex()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    // Palettes are small and independent of the pixels, so they go up on
    // their own rather than riding on a document flush that may not happen.
    const palettes = report(
      migrateLocalPalettes({
        local: createLocalPalettes(localStorage),
        remote: {
          create: async (name, colors) =>
            await convex.mutation(api.palettes.create, {
              name,
              colors: [...colors],
            }),
          recordUsed: (hex) =>
            convex.mutation(api.palettes.recordUsed, { hex }),
        },
      }),
      "carry-palettes",
      {
        moved: (count) =>
          count === 1
            ? "Your palette is now on your account."
            : `${count} palettes are now on your account.`,
        left: "Some palettes could not be saved to your account. They are safe on this device and will retry next time.",
        unread:
          "Palettes could not be checked. They remain safe on this device.",
      }
    )

    // Brushes go up the same way and for the same reason: a brush shaped
    // before signing in is work, and it should be on the account rather than
    // stranded on the browser that made it (25). Both kinds are one library
    // to the artist, so one toast counts them.
    const brushes = report(
      carryBrushes(convex, localStorage),
      "carry-brushes",
      {
        moved: (count) =>
          count === 1
            ? "Your brush is now on your account."
            : `${count} brushes are now on your account.`,
        left: "Some brushes could not be saved to your account. They are safe on this device and will retry next time.",
        unread:
          "Brushes could not be checked. They remain safe on this device.",
      }
    )

    let firstMoved = false
    /** Each one's picture, drawn one at a time and ahead of its turn. */
    const pictures = new Map<string, Promise<Uint8Array | undefined>>()
    const move = () =>
      migrateAnonymousDocuments({
        blobs: createLocalBlobStore(),
        remote: {
          claimDocument: async (source) =>
            await convex.mutation(api.documents.claimAnonymous, {
              sourceId: source.id,
              name: source.name,
              width: source.width,
              height: source.height,
            }),
          forDocument: (documentId) =>
            createConvexRemoteIndex(convex, documentId as Id<"documents">),
        },
        onFound: (manifests) => {
          startCarrying(
            manifests.map(({ id, name, width, height }) => ({
              id,
              name: name ?? DEFAULT_DOCUMENT_NAME,
              width,
              height,
            }))
          )
          let last: Promise<unknown> = Promise.resolve()
          for (const { id } of manifests) {
            // The one waited for goes up without delay: the studio it goes
            // back to draws its picture with the next change.
            if (id === first) continue
            const picture = last.then(() => renderDrawing(id))
            last = picture.then(
              (bytes) => bytes && showCarriedPicture(id, bytes)
            )
            pictures.set(id, picture)
          }
        },
        picture: ({ id }) => pictures.get(id) ?? Promise.resolve(undefined),
        onPreview: recordLocalPreview,
        onConfirmed: () => resetAnonymousDocumentId(),
        first,
        onFailed: ({ id }) => carryingFailed(id),
        onMoved: ({ id, name }, documentId, without) => {
          arrived(id)
          if (without.length > 0)
            sayWithoutOriginals(id, name ?? DEFAULT_DOCUMENT_NAME, without)
          if (id !== first) return
          firstMoved = true
          onFirst?.(documentId)
        },
      })
    const drawings = moving
      ? moving.then(() => undefined)
      : report((moving = move()), "carry-drawings", {
          moved: (count) =>
            count === 1
              ? "Your local drawing is now in your library."
              : `${count} local drawings are now in your library.`,
          left: "Some local drawings could not be uploaded. They are safe on this device and will retry next time.",
          unread:
            "Local drawings could not be checked. They remain safe on this device.",
        }).finally(() => {
          moving = null
        })

    // Whoever waits for the first is told that it stays here only once all is
    // over: what they do next is likely to start this again.
    void Promise.all([palettes, brushes, drawings]).then(() => {
      if (!firstMoved) onFirst?.()
    })
  }, [convex, first, onFirst])

  return null
}
