"use client"

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import Link from "next/link"
import type { Ref, RefObject } from "react"

import { PANEL } from "@/components/ui/styles"
import type { Engine, EngineSnapshot } from "@/engine"
import { leaves } from "@/lib/motion"
import { cn } from "@/lib/utils"

import type { ShareLink } from "../lib/share-link"
import type { RunCommand } from "../lib/studio-commands"
import type { SyncState } from "../lib/sync-state"
import type { StudioEdges } from "../lib/use-studio-edges"
import type { VersionHistory } from "../lib/use-version-history"
import { DeviceOnly } from "./device-only"
import { DocumentName, type NewDocumentDialog } from "./document-name"
import { DryingPausedPill } from "./drying-paused-pill"
import { IconButton } from "./icon-button"
import { LoadingSlot } from "./loading-slot"
import { FAINT_REDO } from "./opening-screen"
import { ShareExport } from "./share-export"
import { EdgeFade, EdgePin, StudioEdge, UNCOVERED } from "./studio-edge"
import { SyncButton } from "./sync-button"
import { VersionPanel } from "./version-panel"

/**
 * The top edge: the way back to the library, what the document is called and
 * whether it is safe, and the controls that act on it as a whole. While drying
 * is paused it says so, hidden or not.
 */
export function TopEdge({
  engine,
  documentId,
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
  retried,
  reconnected,
  onRetrySync,
  onSyncFailureSeen,
  covered,
  barUp,
  pillRef,
  history,
  historyOpen,
  onToggleHistory,
  onCloseHistory,
  syncRef,
  edges,
  whyNot,
  runCommand,
}: {
  engine: Engine
  /** What the painting is kept under, which signing in to share comes back to. */
  documentId?: string
  snapshot: Pick<
    EngineSnapshot,
    | "board"
    | "canRedo"
    | "canUndo"
    | "dryingPaused"
    | "height"
    | "loading"
    | "loadProgress"
    | "unsyncedChanges"
    | "paper"
    | "previewingVersion"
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
  /** See `SyncButton`. */
  retried: boolean
  reconnected: boolean
  onRetrySync(): void
  /** The artist has been to the icon of a sync that failed. */
  onSyncFailureSeen(): void
  /** The brush editor lies over the controls at the right. */
  covered: boolean
  /** A tool's bar, or a box's, is at the middle of the top. */
  barUp: boolean
  /** The Drying paused pill, which that bar has to stay out of the way of. */
  pillRef: Ref<HTMLButtonElement>
  history: VersionHistory
  historyOpen: boolean
  onToggleHistory(): void
  onCloseHistory(): void
  /** The sync icon, which takes focus back when the history closes. */
  syncRef: RefObject<HTMLButtonElement | null>
  edges: StudioEdges
  /** Why a command would do nothing right now, if it would. */
  whyNot(id: string): string | undefined
  runCommand: RunCommand
}) {
  return (
    <StudioEdge edge="top" edges={edges} parts>
      {/* In line with the tools below it, which the left ruler moves too. */}
      <div className="absolute top-5.5 left-[calc(--spacing(5.5)+var(--rulers))] flex h-9 items-center">
        {/* The bar at the middle keeps its place, so a long title is cut short
            of it. Signed out there is more beside the title, and in a window
            under 1440 wide the bar stands below instead. */}
        <EdgeFade
          edge="top"
          edges={edges}
          className={cn(
            "flex min-w-0 items-center",
            history.shown
              ? "max-w-[calc(50vw-256px-var(--rulers))]"
              : barUp &&
                  (synced
                    ? "min-[1280px]:max-w-[calc(50vw-356px-var(--rulers))]"
                    : "min-[1440px]:max-w-[calc(50vw-356px-var(--rulers))]")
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
              <Link href={libraryHref}>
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
          {/* The two chips overlap a little, as the first is drawn round an icon
              and this one round words. */}
          <div className="z-1 -ml-0.5 flex min-w-0">
            <DocumentName
              engine={engine}
              snapshot={snapshot}
              name={documentName}
              onRename={onRename}
              newDocumentDialog={newDocumentDialog}
              open={cardOpen}
              onOpenChange={onCardOpen}
              runCommand={runCommand}
            />
          </div>
          {/* The sync slot opens the version history: restore points only exist
              for a document with a cloud copy behind it (§9.4), so one without
              has neither. */}
          {synced && (
            <div className="ml-1.75 flex">
              <SyncButton
                ref={syncRef}
                state={sync}
                loading={snapshot.loading ? snapshot.loadProgress : undefined}
                retried={retried}
                reconnected={reconnected}
                unsynced={snapshot.unsyncedChanges}
                historyOpen={historyOpen}
                onToggleHistory={onToggleHistory}
                onRetry={onRetrySync}
                onFailureSeen={(byPointer) => {
                  onSyncFailureSeen()
                  if (byPointer) edges.linger("top")
                }}
              />
              {historyOpen && (
                <div
                  ref={leaves}
                  data-takes-pointer
                  className={cn(
                    "absolute top-11 left-0.5 slide-in-from-top-2 slide-out-to-top-1",
                    PANEL
                  )}
                >
                  <VersionPanel
                    history={history}
                    onClose={onCloseHistory}
                    backTo={syncRef}
                  />
                </div>
              )}
            </div>
          )}
          {!synced && <DeviceOnly />}
          <EdgePin
            edge="top"
            edges={edges}
            className={synced ? "ml-1.5" : "ml-2"}
          />
        </EdgeFade>
        {snapshot.dryingPaused && (
          <DryingPausedPill
            ref={pillRef}
            held={snapshot.previewingVersion}
            onResume={() =>
              void engine.dispatch({ type: "setDryingPaused", paused: false })
            }
          />
        )}
        {/* With no account there is no sync slot, and it stands last so that
            its going moves nothing. */}
        {!synced && snapshot.loading && (
          <EdgeFade edge="top" edges={edges} className="ml-1.5 flex">
            <LoadingSlot
              says={`Loading the rest of the painting · ${Math.floor(snapshot.loadProgress * 100)}%`}
            />
          </EdgeFade>
        )}
      </div>

      <EdgeFade
        edge="top"
        edges={edges}
        inert={covered}
        data-covered={covered || undefined}
        className={cn(
          "absolute top-5.5 right-5.5 flex h-9 items-center gap-1",
          UNCOVERED
        )}
      >
        <IconButton
          label="Undo"
          command="edit.undo"
          side="bottom"
          size="icon-lg"
          disabled={!snapshot.canUndo || snapshot.loading}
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
          disabled={!snapshot.canRedo || snapshot.loading}
          reason={whyNot("edit.redo")}
          onClick={() => runCommand("edit.redo")}
          className={cn("mr-6", snapshot.loading && FAINT_REDO)}
        >
          <ArrowClockwiseIcon />
        </IconButton>
        <ShareExport
          engine={engine}
          documentId={documentId}
          size={snapshot}
          painting={documentName}
          share={shareLink}
          online={sync !== "offline"}
          open={shareExportOpen}
          onOpenChange={onShareExportOpen}
          whyNot={whyNot("document.shareExport")}
        />
      </EdgeFade>
    </StudioEdge>
  )
}
