"use client"

import { ArrowsClockwiseIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

import { StateMessage } from "./state-message"

/**
 * The graphics device stopped (app redesign 15): the last frame stays under
 * the paper veil. `restarting` while another is asked for and the painting
 * replayed, `failed` once that did not work, when only the page can start the
 * card fresh.
 */
export function CanvasStopped({
  state,
  onRestart,
}: {
  state: "stopped" | "restarting" | "failed"
  onRestart(): void
}) {
  const failed = state === "failed"
  const restarting = state === "restarting"
  return (
    <div data-testid="canvas-stopped" className="absolute inset-0 bg-paper/85">
      <StateMessage
        role="alert"
        title={
          failed
            ? "The canvas still can't draw."
            : "The canvas stopped drawing."
        }
        body={
          failed
            ? "Reload the page to start the graphics card fresh. Your painting is saved."
            : "The graphics card reset. Your painting is safe; nothing you drew is lost."
        }
      >
        {/* One button throughout, so the keyboard stays on it and the change
            of words moves nothing. */}
        <Button
          variant="outline"
          // Held back only while it is at work, which is drawn in ink-2.
          className="w-36 pl-3 aria-disabled:text-ink-2"
          aria-disabled={restarting || undefined}
          aria-busy={restarting || undefined}
          onClick={failed ? () => window.location.reload() : onRestart}
        >
          {restarting ? <Spinner aria-hidden arc /> : <ArrowsClockwiseIcon />}
          {restarting
            ? "Restarting…"
            : failed
              ? "Reload page"
              : "Restart canvas"}
        </Button>
      </StateMessage>
    </div>
  )
}
