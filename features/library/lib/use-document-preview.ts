"use client"

import { useAction } from "convex/react"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import {
  cachedSignedUrl,
  deviceState,
  forgetSignedUrl,
  localPreviewIsCurrent,
  previewIsStale,
  rememberSignedUrl,
  subscribeDeviceState,
} from "@/features/library/lib/preview-cache"

/** A document's picture, from this device or from the account. */
export function useDocumentPreview(document: Doc<"documents">): {
  /** Null while there is none at hand. */
  url: string | null
  /** There is no picture at hand, and one is coming. */
  loading: boolean
  /** A picture has been drawn. */
  ready: boolean
  /** The picture is behind the document, and a newer one is coming. */
  updating: boolean
  onLoad(): void
  onError(): void
} {
  const previewDownload = useAction(api.tilesActions.presignPreviewDownload)
  const documentId = document._id
  const version = document.previewVersion
  const device = useSyncExternalStore(
    subscribeDeviceState,
    () => deviceState(documentId),
    () => undefined
  )
  const showLocal = localPreviewIsCurrent(device?.local, version)
  // Read on every render, so a card coming back into view shows its picture
  // on the first frame, from a URL the browser has already loaded.
  const cached =
    version === undefined ? undefined : cachedSignedUrl(documentId, version)
  const [signed, setSigned] = useState<{
    version: number
    url: string
  } | null>(null)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const onError = useCallback(() => {
    forgetSignedUrl(documentId)
    setSigned(null)
    setLoaded(null)
    setAttempt((value) => value + 1)
  }, [documentId])

  useEffect(() => {
    // Nothing to fetch: no preview yet, this device's own picture is the
    // newer one, or a signed URL for this version is still good.
    if (version === undefined || showLocal || cached) return
    let current = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let retryMs = 1_000
    const load = () => {
      void previewDownload({ documentId }).then(
        (url) => {
          if (!current) return
          rememberSignedUrl(documentId, version, url)
          setSigned({ version, url })
        },
        () => {
          if (!current) return
          timer = setTimeout(load, retryMs)
          retryMs = Math.min(retryMs * 2, 60_000)
        }
      )
    }
    load()
    return () => {
      current = false
      if (timer) clearTimeout(timer)
    }
  }, [attempt, cached, documentId, version, showLocal, previewDownload])

  // A signature for an older version is still a picture of the document, and
  // better than a blank card while the newer one is fetched.
  const shown = showLocal
    ? { url: device!.local!.url, version }
    : cached
      ? { url: cached, version }
      : signed
  const url = shown?.url ?? null
  const stale =
    previewIsStale(device, shown?.version, version) ||
    // Swapping one picture for another, the browser keeps the old one up
    // until the new one decodes. A card's first picture has nothing older
    // on screen to be mistaken for current, so it is not "updating".
    (loaded !== null && url !== null && url !== loaded)
  const syncing = device?.syncingSince !== undefined
  return {
    url,
    loading: url === null && stale,
    ready: loaded !== null,
    // Waiting for a picture the account already has is not a change under way.
    updating: stale && (url !== null || syncing),
    onLoad: useCallback(() => setLoaded(url), [url]),
    onError,
  }
}
