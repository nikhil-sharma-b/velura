"use client"

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import Link from "next/link"

import { DEFAULT_DOCUMENT_NAME } from "@/convex/lib/documents"
import type { Engine, EngineSnapshot } from "@/engine"
import { cn } from "@/lib/utils"

import type { RunCommand } from "../lib/studio-commands"
import type { SyncState } from "../lib/sync-state"
import type { StudioEdges } from "../lib/use-studio-edges"
import { BoardControl } from "./board-control"
import { ExportDialog } from "./export-dialog"
import { IconButton } from "./icon-button"
import { NewArtworkButton } from "./new-artwork-button"
import { PaperPicker } from "./paper-picker"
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
  storedIn,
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
    "board" | "canRedo" | "canUndo" | "dryingPaused" | "loading" | "paper"
  >
  /** The document's title; one with none is called `DEFAULT_DOCUMENT_NAME`. */
  documentName?: string
  /** Where the work is kept; null for a session that does not outlive the tab. */
  storedIn: "cloud" | "device" | null
  /** Where "Back to documents" goes; a studio with no library has none. */
  libraryHref?: string
  sync: SyncState
  onRetrySync(): void
  /** The artist has been to the icon of a sync that failed. */
  onSyncFailureSeen(): void
  /** The brush editor lies over the controls at the right. */
  covered: boolean
  /** The selection tools' bar, or a box's, is at the middle of the top. */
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
          of it, and between 1280 and 1440 the note on where work is kept goes,
          leaving the way to keep it. */}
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
          // Without a library to start another piece from, the slot that leads
          // back to one starts a new artwork instead.
          <NewArtworkButton
            disabled={historyBusy}
            onConfirm={() => runCommand("document.clear")}
          />
        )}
        <span className="ml-1.5 max-w-60 truncate text-label">
          {documentName || DEFAULT_DOCUMENT_NAME}
        </span>
        {/* The sync slot opens the version history: restore points only exist
            for a document with a cloud copy behind it (§9.4), so one without
            has neither. */}
        {storedIn === "cloud" && (
          <div className="relative ml-3.5">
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
        <EdgePin edge="top" edges={edges} className="ml-1.5" />
        <div className="ml-3 flex shrink-0 gap-3 text-meta whitespace-nowrap text-ink-2">
          {/* Paint left wet on purpose looks like a brush gone wrong to an
              artist who has forgotten (fluid brushes 18). */}
          {snapshot.dryingPaused && (
            <span data-testid="drying-paused">Drying paused</span>
          )}
          {storedIn === "device" && (
            <>
              <span className={cn(barUp && "min-[1280px]:max-[1440px]:hidden")}>
                Saved on this device
              </span>
              {/* A full navigation is deliberate: where OPFS is absent,
                  AnonymousStudio's beforeunload guard must get a chance to stop
                  in-memory work from being discarded. */}
              {/* oxlint-disable-next-line next/no-html-link-for-pages */}
              <a
                href="/signin"
                className="rounded-xs text-ink underline underline-offset-3"
              >
                Sign in to keep it
              </a>
            </>
          )}
        </div>
      </div>

      <div
        inert={covered}
        className="absolute top-5.5 right-5.5 flex h-9 items-center gap-1 inert:invisible"
      >
        {/* The document's paper, and the board it lies on (fluid brushes 15,
            38): here until the document card has them (app redesign code 39).
            Not while a version is being opened or taken back, which would
            carry the choice into it. */}
        <PaperPicker
          engine={engine}
          paper={snapshot.paper}
          disabled={historyBusy}
        />
        <BoardControl
          engine={engine}
          board={snapshot.board}
          disabled={historyBusy}
        />
        <IconButton
          label="Undo"
          command="edit.undo"
          side="bottom"
          size="icon-lg"
          disabled={!snapshot.canUndo || historyBusy}
          reason={whyNot("edit.undo")}
          onClick={() => runCommand("edit.undo")}
          className="ml-4"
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
        <ExportDialog engine={engine} />
      </div>
    </StudioEdge>
  )
}
