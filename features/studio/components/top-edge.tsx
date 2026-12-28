"use client"

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import Link from "next/link"

import type { Engine, EngineSnapshot } from "@/engine"
import { cn } from "@/lib/utils"

import type { ShareLink } from "../lib/share-link"
import type { RunCommand } from "../lib/studio-commands"
import type { SyncState } from "../lib/sync-state"
import type { StudioEdges } from "../lib/use-studio-edges"
import { DocumentName, type NewDocumentDialog } from "./document-name"
import { IconButton } from "./icon-button"
import { ShareExport } from "./share-export"
import { EdgePin, StudioEdge } from "./studio-edge"
import { SyncButton } from "./sync-button"
import { VersionPanel, type VersionPreviewState } from "./version-panel"

/**
 * The top edge: the way back to the library, what the document is called and
 * whether it is safe, and the controls that act on it as a whole.
 */
export function TopEdge({
  engine,
  snapshot,
  documentName,
  onRename,
  newDocumentDialog,
  cardOpen,
  onCardOpen,
  shareLink,
  shareExportOpen,
  onShareExportOpen,
  synced,
  libraryHref,
  sync,
  onRetrySync,
  onSyncFailureSeen,
  covered,
  barUp,
  historyOpen,
  historyBusy,
  onToggleHistory,
  onCloseHistory,
  onVersionPreviewChange,
  edges,
  whyNot,
  runCommand,
}: {
  engine: Engine
  snapshot: Pick<
    EngineSnapshot,
    | "board"
    | "canRedo"
    | "canUndo"
    | "dryingPaused"
    | "height"
    | "loading"
    | "paper"
    | "wet"
    | "width"
  >
  documentName: string
  onRename(name: string): Promise<unknown>
  newDocumentDialog?: NewDocumentDialog
  /** The card the name opens. */
  cardOpen: boolean
  onCardOpen(open: boolean): void
  /** The painting's link, for a studio with an account to keep it on. */
  shareLink?: ShareLink
  /** The card the Share & export button opens. */
  shareExportOpen: boolean
  onShareExportOpen(open: boolean): void
  /** The work goes to an account; without one it is on this device alone. */
  synced: boolean
  /** Where "Back to documents" goes; a studio with no library has none. */
  libraryHref?: string
  sync: SyncState
  onRetrySync(): void
  /** The artist has been to the icon of a sync that failed. */
  onSyncFailureSeen(): void
  /** The brush editor lies over the controls at the right. */
  covered: boolean
  /** A tool's bar, or a box's, is at the middle of the top. */
  barUp: boolean
  historyOpen: boolean
  /** A version is being opened or taken back, so the document must hold still. */
  historyBusy: boolean
  onToggleHistory(): void
  onCloseHistory(): void
  onVersionPreviewChange(state: VersionPreviewState): void
  edges: StudioEdges
  /** Why a command would do nothing right now, if it would. */
  whyNot(id: string): string | undefined
  runCommand: RunCommand
}) {
  return (
    <StudioEdge edge="top" edges={edges}>
      {/* The bar at the middle keeps its place, so a long title is cut short
          of it. */}
      <div
        className={cn(
          // In line with the tools below it, which the left ruler moves too.
          "absolute top-5.5 left-[calc(--spacing(5.5)+var(--rulers))] flex h-9 items-center",
          barUp && "min-[1280px]:max-w-[calc(50vw-356px-var(--rulers))]"
        )}
      >
        {libraryHref ? (
          // An in-app navigation: unmounting the canvas sends what has not
          // synced yet, so leaving this way loses nothing.
          <IconButton
            label="Back to documents"
            side="bottom"
            size="icon-lg"
            asChild
          >
            {/* Not while a version is being opened or taken back: leaving
                mid-way would sync that half-finished state as the document. A
                link cannot be disabled, so it refuses the click instead. */}
            <Link
              href={libraryHref}
              aria-disabled={historyBusy || undefined}
              tabIndex={historyBusy ? -1 : undefined}
              onClick={(event) => {
                if (historyBusy) event.preventDefault()
              }}
            >
              <SquaresFourIcon />
            </Link>
          </IconButton>
        ) : (
          // Signed out, the documents are a sign-in away, and this painting goes
          // to them with it. A full navigation is deliberate: where OPFS is
          // absent, AnonymousStudio's beforeunload guard must get a chance to
          // stop in-memory work from being discarded.
          <IconButton
            label="Documents"
            detail="Sign in to keep this painting"
            aria-label="Documents: sign in to keep this painting"
            side="bottom"
            size="icon-lg"
            asChild
          >
            {/* oxlint-disable-next-line next/no-html-link-for-pages */}
            <a href="/signin">
              <SquaresFourIcon />
            </a>
          </IconButton>
        )}
        {/* Not while a version is being opened or taken back, which would
            carry what is chosen here into it. The two chips overlap a little,
            as the first is drawn round an icon and this one round words. */}
        <div className="z-1 -ml-0.5 flex min-w-0">
          <DocumentName
            engine={engine}
            snapshot={snapshot}
            name={documentName}
            onRename={onRename}
            newDocumentDialog={newDocumentDialog}
            open={cardOpen}
            onOpenChange={onCardOpen}
            disabled={historyBusy}
            runCommand={runCommand}
          />
        </div>
        {/* The sync slot opens the version history: restore points only exist
            for a document with a cloud copy behind it (§9.4), so one without
            has neither. */}
        {synced && (
          <div className="relative ml-1.75 flex">
            <SyncButton
              state={sync}
              historyOpen={historyOpen}
              onToggleHistory={onToggleHistory}
              onRetry={onRetrySync}
              onFailureSeen={(byPointer) => {
                onSyncFailureSeen()
                if (byPointer) edges.linger("top")
              }}
              // Closing while a version is still being opened would let it land
              // after the panel had gone, with nothing left to take it back —
              // the same reason the panel's own close waits. Nor while tiles
              // are still loading: they would land on top of a version
              // previewed now, and restoring it would keep that mix.
              disabled={historyBusy || (snapshot.loading && !historyOpen)}
            />
            {historyOpen && (
              <div
                data-takes-pointer
                className="absolute top-full left-0 mt-3.5"
              >
                <VersionPanel
                  engine={engine}
                  onClose={onCloseHistory}
                  onPreviewStateChange={onVersionPreviewChange}
                  locked={historyBusy}
                />
              </div>
            )}
          </div>
        )}
        <EdgePin
          edge="top"
          edges={edges}
          className={synced ? "ml-1.5" : "ml-1.25"}
        />
      </div>

      <div
        inert={covered}
        className="absolute top-5.5 right-5.5 flex h-9 items-center gap-1 inert:invisible"
      >
        <IconButton
          label="Undo"
          command="edit.undo"
          side="bottom"
          size="icon-lg"
          disabled={!snapshot.canUndo || historyBusy}
          reason={whyNot("edit.undo")}
          onClick={() => runCommand("edit.undo")}
        >
          <ArrowCounterClockwiseIcon />
        </IconButton>
        <IconButton
          label="Redo"
          command="edit.redo"
          side="bottom"
          size="icon-lg"
          disabled={!snapshot.canRedo || historyBusy}
          reason={whyNot("edit.redo")}
          onClick={() => runCommand("edit.redo")}
          className="mr-6"
        >
          <ArrowClockwiseIcon />
        </IconButton>
        <ShareExport
          engine={engine}
          size={snapshot}
          painting={documentName}
          share={shareLink}
          online={sync !== "offline"}
          open={shareExportOpen}
          onOpenChange={onShareExportOpen}
        />
      </div>
    </StudioEdge>
  )
}
