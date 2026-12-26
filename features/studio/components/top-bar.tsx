"use client"

import {
  ArrowLeftIcon,
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  ClockCounterClockwiseIcon,
} from "@phosphor-icons/react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { DEFAULT_DOCUMENT_NAME } from "@/convex/lib/documents"
import type { Engine, EngineSnapshot, SyncStatus } from "@/engine"

import type { RunCommand } from "../lib/studio-commands"
import { BoardControl } from "./board-control"
import { ExportDialog } from "./export-dialog"
import { IconButton } from "./icon-button"
import { NewArtworkButton } from "./new-artwork-button"
import { PaperPicker } from "./paper-picker"
import { VersionPanel, type VersionPreviewState } from "./version-panel"

/** What the sync-status pill says, from genuine upload state — never a guess. */
function syncStatusLabel(status: SyncStatus | null): string {
  switch (status) {
    case "syncing":
      return "Syncing…"
    case "fully-synced":
      return "Synced"
    case "saved-locally":
      return "Saved on this device"
    default:
      return ""
  }
}

/**
 * The top edge: what the document is called and whether it is safe, anything
 * wrong with it, and the controls that act on the document as a whole.
 */
export function TopBar({
  engine,
  snapshot,
  documentName,
  storedIn,
  openElsewhere,
  libraryHref,
  historyOpen,
  historyBusy,
  onToggleHistory,
  onCloseHistory,
  onVersionPreviewChange,
  runCommand,
}: {
  engine: Engine
  snapshot: Pick<
    EngineSnapshot,
    | "board"
    | "canRedo"
    | "canUndo"
    | "dryingPaused"
    | "loading"
    | "paper"
    | "problem"
    | "syncStatus"
  >
  /** The document's title; one with none is called `DEFAULT_DOCUMENT_NAME`. */
  documentName?: string
  /** Where the work is kept; null for a session that does not outlive the tab. */
  storedIn: "cloud" | "device" | null
  /** Whether another tab or device currently has this same document open. */
  openElsewhere: boolean
  /** Where "Back to documents" goes; a studio with no library has none. */
  libraryHref?: string
  historyOpen: boolean
  /** A version is being opened or taken back, so the document must hold still. */
  historyBusy: boolean
  onToggleHistory(): void
  onCloseHistory(): void
  onVersionPreviewChange(state: VersionPreviewState): void
  runCommand: RunCommand
}) {
  return (
    <>
      <div className="pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-studio-edge bg-studio-surface/85 px-4 py-1.5 text-xs shadow-sm backdrop-blur">
        <span>{documentName || DEFAULT_DOCUMENT_NAME}</span>
        {/* Paint left wet on purpose looks like a brush gone wrong to an artist
            who has forgotten (fluid brushes 18). */}
        {snapshot.dryingPaused && (
          <span data-testid="drying-paused">Drying paused</span>
        )}
        {snapshot.loading && (
          <span className="text-muted-foreground" data-testid="load-status">
            Loading…
          </span>
        )}
        {storedIn === "cloud" && (
          <span
            className="text-muted-foreground"
            data-testid="sync-status"
            data-sync-status={snapshot.syncStatus ?? undefined}
          >
            {syncStatusLabel(snapshot.syncStatus)}
          </span>
        )}
        {storedIn === "device" && (
          <>
            <span className="text-muted-foreground">Saved on this device</span>
            <Button asChild size="sm" className="pointer-events-auto">
              {/* A full navigation is deliberate: where OPFS is absent,
                  AnonymousStudio's beforeunload guard must get a chance to stop
                  in-memory work from being discarded. */}
              {/* oxlint-disable-next-line next/no-html-link-for-pages */}
              <a href="/signin">Sign in to keep it</a>
            </Button>
          </>
        )}
      </div>
      {snapshot.problem && (
        <div
          role="alert"
          data-recovery-action={snapshot.problem.action}
          className="absolute top-14 left-1/2 max-w-xl -translate-x-1/2 rounded-lg border border-destructive/40 bg-studio-surface/95 px-4 py-3 text-sm shadow-lg"
        >
          {snapshot.problem.message}
        </div>
      )}
      {openElsewhere && (
        <div
          role="alert"
          data-testid="open-elsewhere-warning"
          className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 rounded-full border border-border bg-popover px-4 py-1.5 text-xs text-popover-foreground shadow-sm backdrop-blur dark:border-amber-500/50 dark:bg-amber-950/90 dark:text-amber-200"
        >
          Also open on another device — work here may conflict with it.
        </div>
      )}

      <div className="absolute top-3 left-3 flex gap-1 rounded-xl border border-studio-edge bg-studio-surface/88 p-1.5 shadow-lg backdrop-blur-xl">
        {libraryHref && (
          <>
            {/* An in-app navigation: unmounting the canvas sends what has not
                synced yet, so leaving this way loses nothing. */}
            <IconButton
              variant="ghost"
              size="icon"
              label="Back to documents"
              side="bottom"
              className="rounded-lg aria-disabled:pointer-events-none aria-disabled:opacity-50"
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
                <ArrowLeftIcon />
              </Link>
            </IconButton>
            <span
              aria-hidden
              className="mx-0.5 w-px self-stretch bg-studio-edge"
            />
          </>
        )}
        {/* Without a library to start another piece from, the slot that leads
            back to one starts a new artwork instead. */}
        {!libraryHref && (
          <>
            <NewArtworkButton
              disabled={historyBusy}
              onConfirm={() => runCommand("document.clear")}
            />
            <span
              aria-hidden
              className="mx-0.5 w-px self-stretch bg-studio-edge"
            />
          </>
        )}
        <ExportDialog engine={engine} />
        {/* The document's paper (fluid brushes 15): the document's, like
            export, not the brush's. Not while a version is being opened or
            taken back, which would carry the choice into it. */}
        <PaperPicker
          engine={engine}
          paper={snapshot.paper}
          disabled={historyBusy}
        />
        {/* The board the paper lies on (fluid brushes 38), beside it. */}
        <BoardControl
          engine={engine}
          board={snapshot.board}
          disabled={historyBusy}
        />
        <IconButton
          variant="ghost"
          size="icon"
          label="Undo"
          command="edit.undo"
          side="bottom"
          disabled={!snapshot.canUndo || historyBusy}
          onClick={() => runCommand("edit.undo")}
          className="rounded-lg"
        >
          <ArrowUUpLeftIcon />
        </IconButton>
        <IconButton
          variant="ghost"
          size="icon"
          label="Redo"
          command="edit.redo"
          side="bottom"
          disabled={!snapshot.canRedo || historyBusy}
          onClick={() => runCommand("edit.redo")}
          className="rounded-lg"
        >
          <ArrowUUpRightIcon />
        </IconButton>
        {/* Beside undo and redo because it is the same kind of control — a way
            through the document's past — and the panel hangs from the button
            that opened it. Restore points only exist for a document with a
            cloud copy behind it (§9.4), so an anonymous local document is not
            shown a door to them. */}
        {storedIn === "cloud" && (
          <div className="relative">
            <IconButton
              variant={historyOpen ? "default" : "ghost"}
              size="icon"
              label="Version history"
              side="bottom"
              aria-pressed={historyOpen}
              aria-expanded={historyOpen}
              // Closing while a version is still being opened would let it land
              // after the panel had gone, with nothing left to take it back —
              // the same reason the panel's own close waits. Nor while tiles
              // are still loading: they would land on top of a version
              // previewed now, and restoring it would keep that mix.
              disabled={historyBusy || (snapshot.loading && !historyOpen)}
              onClick={onToggleHistory}
              className="rounded-lg"
            >
              <ClockCounterClockwiseIcon />
            </IconButton>
            {historyOpen && (
              <VersionPanel
                engine={engine}
                onClose={onCloseHistory}
                onPreviewStateChange={onVersionPreviewChange}
                locked={historyBusy}
                className="absolute top-full left-0 mt-3.5"
              />
            )}
          </div>
        )}
      </div>
    </>
  )
}
