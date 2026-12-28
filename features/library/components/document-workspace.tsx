"use client"

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvex,
  useQueries,
  useQuery,
} from "convex/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type ComponentProps, useCallback, useEffect, useMemo } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { normalisePaper } from "@/engine/doc/paper"
import { NewDocumentDialog } from "@/features/library/components/new-document-dialog"
import { createConvexRemoteIndex } from "@/features/library/lib/convex-remote-index"
import {
  knownDocument,
  recordLocalPreview,
  recordSyncStatus,
  rememberDocument,
} from "@/features/library/lib/preview-cache"
import { tabSessionId } from "@/features/library/lib/tab-session"
import { useOpeningPreview } from "@/features/library/lib/use-opening-preview"
import { PreferencesSync } from "@/features/commands/components/preferences-sync"
import { useConvexPaletteStore } from "@/features/color/lib/convex-palette-store"
import { useConvexVectorBrushStore } from "@/features/studio/lib/convex-vector-brush-store"
import { useConvexBrushStore } from "@/features/studio/lib/convex-brush-store"
import { CanvasHost } from "@/features/studio/components/canvas-host"
import { OpeningScreen } from "@/features/studio/components/opening-screen"
import type { ShareLink } from "@/features/studio/lib/share-link"
import { sendNow } from "@/lib/send-now"

/**
 * Opens a document. The row supplies identity and access — it must exist and
 * belong to the signed-in artist before the engine is mounted — and the id it
 * supplies is what the pixels are stored locally under, and synced to, (§9.2).
 */
export function DocumentWorkspace({ documentId }: { documentId: string }) {
  return (
    <>
      <AuthLoading>
        <OpeningDocument documentId={documentId} />
      </AuthLoading>
      <Unauthenticated>
        <RedirectToSignIn />
      </Unauthenticated>
      <Authenticated>
        <PreferencesSync />
        {/* The segment is unvalidated text until Convex resolves it; a bad or
            foreign id throws in the query and lands on the error boundary. */}
        {/* Keyed, as the studio starts one document from another: the canvas
            of the one is never the other's. */}
        <OwnedDocument
          key={documentId}
          documentId={documentId as Id<"documents">}
        />
      </Authenticated>
    </>
  )
}

/** One id per tab, kept across reloads: what a heartbeat is filed under. */
function useSessionId(): string {
  return useMemo(() => tabSessionId(), [])
}

/** Keeps this tab's presence row alive while the document stays open (18). */
function useHeartbeat(documentId: Id<"documents">, sessionId: string) {
  const convex = useConvex()
  useEffect(() => {
    const beat = () =>
      void convex.mutation(api.sessions.heartbeat, { documentId, sessionId })
    beat()
    // Comfortably inside the backend's active window, so a beat missed to a
    // slow tick or a backgrounded tab does not read as "closed".
    const interval = setInterval(beat, 5_000)
    return () => clearInterval(interval)
  }, [convex, documentId, sessionId])
}

/** Before the row is here: what is already known of it, on its paper. */
function OpeningDocument({ documentId }: { documentId: string }) {
  const document = knownDocument(documentId)
  return (
    <main className="fixed inset-0 overflow-hidden">
      <OpeningScreen
        name={document?.name}
        size={document}
        libraryHref="/library"
        synced
      />
    </main>
  )
}

function OwnedDocument({ documentId }: { documentId: Id<"documents"> }) {
  // A document belonging to someone else, or a deleted one, throws in the query
  // rather than resolving to null, so the not-found branch is the error branch.
  const document = useQuery(api.documents.get, { documentId })
  const convex = useConvex()
  const remote = useMemo(
    () => createConvexRemoteIndex(convex, documentId),
    [convex, documentId]
  )
  const rename = useCallback(
    (name: string) =>
      sendNow(convex)(api.documents.rename, { documentId, name }),
    [convex, documentId]
  )
  // Live, so a link made or ended in the library is so here too. Unlike
  // `useQuery` this hands a fault back: the painting can do without its link.
  const { link } = useQueries(
    useMemo(
      () => ({
        link: { query: api.shareLinks.forDocument, args: { documentId } },
      }),
      [documentId]
    )
  ) as { link: ShareLink["current"] | Error }
  const shareLink = useMemo<ShareLink>(
    () => ({
      current: link instanceof Error ? undefined : link,
      create: () => sendNow(convex)(api.shareLinks.create, { documentId }),
      revoke: () => sendNow(convex)(api.shareLinks.revoke, { documentId }),
    }),
    [convex, documentId, link]
  )
  // Palettes belong to the artist rather than to this document, which is what
  // lets a scheme built on one machine be there on the next (23).
  const palettes = useConvexPaletteStore()
  // Brushes likewise belong to the artist rather than to this document, which
  // is what makes a tool shaped on one machine available on the next (25).
  const brushes = useConvexBrushStore()
  const vectorBrushes = useConvexVectorBrushStore()
  const sessionId = useSessionId()
  useHeartbeat(documentId, sessionId)
  const openElsewhere = useQuery(api.sessions.openElsewhere, {
    documentId,
    sessionId,
  })

  if (document === undefined) return <OpeningDocument documentId={documentId} />
  return (
    <LoadedDocument
      document={document}
      remote={remote}
      rename={rename}
      shareLink={shareLink}
      palettes={palettes}
      brushes={brushes}
      vectorBrushes={vectorBrushes}
      openElsewhere={openElsewhere ?? false}
    />
  )
}

/** The studio on a row that is here. */
function LoadedDocument({
  document,
  ...studio
}: {
  document: Doc<"documents">
} & Pick<
  ComponentProps<typeof CanvasHost>,
  | "remote"
  | "shareLink"
  | "palettes"
  | "brushes"
  | "vectorBrushes"
  | "openElsewhere"
> & { rename: NonNullable<ComponentProps<typeof CanvasHost>["onRename"]> }) {
  const { rename, ...rest } = studio
  const documentId = document._id
  const preview = useOpeningPreview(document)
  const { name, width, height } = document
  useEffect(
    () => rememberDocument(documentId, { name, width, height }),
    [documentId, name, width, height]
  )
  const documentSize = { width: document.width, height: document.height }
  // A flushed tree says its own paper; until one there is the document's,
  // chosen as it was made.
  const paper = normalisePaper(
    document.structure === undefined
      ? document.paper
      : (document.structure as { paper?: unknown }).paper
  )
  return (
    <CanvasHost
      documentId={documentId}
      documentName={document.name}
      onRename={rename}
      newDocumentDialog={NewDocumentDialog}
      libraryHref="/library"
      openingPreview={preview}
      documentSize={documentSize}
      paper={paper}
      onPreview={(preview) => recordLocalPreview(documentId, preview)}
      onSyncStatus={(status) => recordSyncStatus(documentId, status)}
      {...rest}
    />
  )
}

function RedirectToSignIn() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/signin")
  }, [router])
  return <CentredSpinner />
}

function CentredSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner />
    </div>
  )
}

export function DocumentNotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-page-title">That document is not here</h1>
      <Button asChild>
        <Link href="/library">Back to the library</Link>
      </Button>
    </main>
  )
}
