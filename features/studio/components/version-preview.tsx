"use client"

import { ArrowsClockwiseIcon } from "@phosphor-icons/react"
import { type RefObject, useRef } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { restorePointLabel } from "../lib/restore-point-label"
import type { VersionHistory } from "../lib/use-version-history"
import { TipHint } from "./studio-bar"

/** Puts a tooltip 10 under the bar, as the tools' bars have theirs. */
const TIP_OFFSET = 16

/**
 * The bar over the painting while an earlier version is on the canvas: which
 * one it is, and the two ways out of looking at it.
 */
export function VersionPreviewBar({ history }: { history: VersionHistory }) {
  const { shown, now, doing } = history
  if (!shown) return null
  return (
    <div
      role="toolbar"
      aria-label="Version preview"
      data-testid="version-preview"
      className="pointer-events-auto flex h-11 items-center rounded-xl raised pr-1.5 pl-4"
    >
      <span role="status" className="text-label whitespace-nowrap">
        Previewing {restorePointLabel(shown.createdAt, now)}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            aria-disabled={!!doing}
            onClick={() => void history.backToNow()}
            className="mx-[9px] px-[9px] font-medium"
          >
            Back to now
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={TIP_OFFSET}>
          Go back to your canvas as you left it
          <TipHint>Esc</TipHint>
        </TooltipContent>
      </Tooltip>
      <Button
        aria-disabled={!!doing}
        onClick={history.ask}
        className="px-[13px]"
      >
        Restore this version
      </Button>
    </div>
  )
}

/** Asks before the version on the canvas takes the document's place. */
export function RestoreVersionDialog({
  history,
  backTo,
}: {
  history: VersionHistory
  /** Takes the keyboard's focus once restored, as what asked has gone. */
  backTo: RefObject<HTMLButtonElement | null>
}) {
  const { shown, now, doing, asking } = history
  const confirm = useRef<HTMLButtonElement>(null)
  const restoring = doing?.is === "restoring"
  return (
    <AlertDialog
      open={!!shown && asking !== "no"}
      onOpenChange={(open) => !open && history.dontRestore()}
    >
      <AlertDialogContent
        // The version it asks about is there to be looked at.
        veil={false}
        // A little above the middle.
        className="-mt-6"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          confirm.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          if (event.defaultPrevented || shown) return
          event.preventDefault()
          backTo.current?.focus()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>
            Restore {shown && restorePointLabel(shown.createdAt, now)}?
          </AlertDialogTitle>
          {asking === "failed" && !restoring ? (
            <AlertDialogDescription
              role="alert"
              className="text-wrap text-vermilion-ink"
            >
              That version could not be saved. Try restoring it again.
            </AlertDialogDescription>
          ) : (
            <AlertDialogDescription>
              Your canvas as it is now is saved as a version first, so you can
              come back to it.
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <span role="status" className="sr-only">
          {restoring && "Restoring…"}
        </span>
        <AlertDialogFooter>
          <AlertDialogCancel aria-disabled={restoring}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            ref={confirm}
            aria-disabled={restoring}
            aria-busy={restoring || undefined}
            aria-label={restoring ? "Restoring…" : undefined}
            className={cn(restoring && "outline-none")}
            onClick={(event) => {
              // It stays up until the version is safe, or could not be.
              event.preventDefault()
              void history.restore()
            }}
          >
            {/* It keeps its width, which is too little for the word. */}
            <span className={cn(restoring && "invisible")}>Restore</span>
            {restoring && (
              <ArrowsClockwiseIcon
                aria-hidden
                className="absolute motion-safe:animate-spin"
              />
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
