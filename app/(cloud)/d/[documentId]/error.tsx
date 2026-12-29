"use client"

import { ConvexError } from "convex/values"
import { useParams } from "next/navigation"

import { DOCUMENT_MISSING } from "@/convex/lib/documents"
import { explainFailure } from "@/engine/errors"
import { DocumentNotFound } from "@/features/library/components/document-not-found"
import { knownDocument } from "@/features/library/lib/preview-cache"
import { OpeningScreen } from "@/features/studio/components/opening-screen"

export default function DocumentError({
  error,
  retry,
}: {
  error: unknown
  retry(): void
}) {
  const { documentId } = useParams<{ documentId: string }>()
  // Missing and someone else's are deliberately the same error, so a stranger
  // learns nothing from the wording.
  if (error instanceof ConvexError && error.data === DOCUMENT_MISSING)
    return <DocumentNotFound documentId={documentId} />
  // Anything else is a painting that may well be there (app redesign 15, 15o).
  return (
    <main className="fixed inset-0 overflow-hidden">
      <OpeningScreen
        name={knownDocument(documentId)?.name}
        libraryHref="/library"
        synced
        failed={{
          body: explainFailure(error, "open").message,
          onRetry: retry,
        }}
      />
    </main>
  )
}
