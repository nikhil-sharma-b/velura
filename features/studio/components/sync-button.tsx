"use client"

import {
  CloudArrowUpIcon,
  CloudCheckIcon,
  CloudSlashIcon,
  CloudWarningIcon,
  type Icon,
} from "@phosphor-icons/react"
import { type RefObject, useEffect, useEffectEvent } from "react"

import type { SyncState } from "../lib/sync-state"
import { IconButton } from "./icon-button"
import { TipHint } from "./studio-bar"

const STATES: Record<
  SyncState,
  { Icon: Icon; says: string; className?: string }
> = {
  saved: {
    Icon: CloudCheckIcon,
    says: "Saved to your account",
    className: "opacity-50",
  },
  waiting: { Icon: CloudArrowUpIcon, says: "Saved on this device" },
  saving: {
    Icon: CloudArrowUpIcon,
    says: "Saving…",
    className: "motion-safe:animate-breathe",
  },
  offline: {
    Icon: CloudSlashIcon,
    says: "Offline. Saved on this device; will sync when you're back.",
  },
  failed: {
    Icon: CloudWarningIcon,
    says: "Couldn't sync",
    className: "text-vermilion-ink",
  },
}

/**
 * Whether the work is safe in the account, in one icon. Pressed, it opens the
 * version history, which that account keeps; after a failed sync it tries
 * again instead.
 */
export function SyncButton({
  ref: button,
  state,
  historyOpen,
  onToggleHistory,
  onRetry,
  onFailureSeen,
  disabled,
}: {
  ref: RefObject<HTMLButtonElement | null>
  state: SyncState
  historyOpen: boolean
  onToggleHistory(): void
  onRetry(): void
  /** The pointer, or else the keyboard, is at the icon of a failed sync. */
  onFailureSeen(byPointer: boolean): void
  disabled: boolean
}) {
  const { Icon, says, className } = STATES[state]
  const failed = state === "failed"
  // An open history is closed by what opened it, whatever became of the sync.
  const retries = failed && !historyOpen
  function look() {
    if (!failed || !button.current?.matches(":hover, :focus-visible")) return
    onFailureSeen(button.current.matches(":hover"))
  }
  // It can fail with the pointer or the focus still there from a retry.
  const lookAgain = useEffectEvent(look)
  useEffect(() => lookAgain(), [failed])
  return (
    <>
      <IconButton
        ref={button}
        label={retries ? `${says}. Retry` : "Version history"}
        // Beside the name where there is room for it, or else under it.
        shortcut={!retries && state !== "offline" && <TipHint>{says}</TipHint>}
        detail={!retries && state === "offline" ? says : undefined}
        // What it opened stands there.
        hushed={historyOpen}
        side="bottom"
        align="start"
        size="icon-lg"
        aria-pressed={retries ? undefined : historyOpen}
        aria-expanded={retries ? undefined : historyOpen}
        disabled={disabled}
        onClick={(event) => {
          // The second click of a double one was for the retry too, which has
          // changed what the button does by now.
          if (event.detail > 1) return
          if (retries) onRetry()
          else onToggleHistory()
        }}
        onPointerEnter={look}
        onFocus={look}
      >
        <Icon className={className} />
      </IconButton>
      <span
        role={failed ? "alert" : undefined}
        className="sr-only"
        data-testid="sync-status"
        data-sync-state={state}
      >
        {says}
      </span>
    </>
  )
}
