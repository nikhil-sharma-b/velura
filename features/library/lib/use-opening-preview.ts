"use client"

import { useAction } from "convex/react"
import { useEffect, useState } from "react"

import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"

import {
  cachedSignedUrl,
  deviceState,
  localPreviewIsCurrent,
  rememberSignedUrl,
} from "./preview-cache"

/**
 * The picture that stands for a painting while it opens (app redesign 15):
 * this device's own where that is the newest, or the account's. Settled on the
 * first one there is and asked for once, as nothing that is saved later is
 * shown.
 */
export function useOpeningPreview(document: Doc<"documents">): string | null {
  const presign = useAction(api.tilesActions.presignPreviewDownload)
  const documentId = document._id
  const version = document.previewVersion
  const [url, setUrl] = useState(() => {
    const local = deviceState(documentId)?.local
    if (localPreviewIsCurrent(local, version)) return local.url
    return version === undefined
      ? null
      : (cachedSignedUrl(documentId, version) ?? null)
  })
  const [asked] = useState(() => (url === null ? version : undefined))
  useEffect(() => {
    if (asked === undefined) return
    let current = true
    void presign({ documentId }).then(
      (signed) => {
        rememberSignedUrl(documentId, asked, signed)
        if (current) setUrl(signed)
      },
      // The painting opens without one.
      () => {}
    )
    return () => {
      current = false
    }
  }, [asked, documentId, presign])
  return url
}
