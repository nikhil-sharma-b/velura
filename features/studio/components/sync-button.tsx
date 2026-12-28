"use client"

import {
  CloudArrowUpIcon,
  CloudCheckIcon,
  CloudSlashIcon,
  CloudWarningIcon,
  type Icon,
} from "@phosphor-icons/react"
import { type RefObject, useEffect, useEffectEvent, useState } from "react"

import type { SyncState } from "../lib/sync-state"
import { IconButton } from "./icon-button"
import { LoadingSlot } from "./loading-slot"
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

const FAILED_AGAIN =
  "Still couldn't sync. Your changes are safe on this device."

/**
 * Where the states of app redesign 15 put their words: one line, centred under
 * the icon, and 16 in from the window's side where that is too far over.
 */
const TIP = {
  sideOffset: 2,
  collisionPadding: 16,
  className: "max-w-none whitespace-nowrap",
} as const

/**
 * Whether the work is safe in the account, in one icon. Pressed, it opens the
 * version history, which that account keeps; after a failed sync it tries
 * again instead. While the painting loads it says how far that has got.
 */
export function SyncButton({
  ref: button,
  state,
  loading,
  retried,
  reconnected,
  unsynced,
  historyOpen,
  onToggleHistory,
  onRetry,
  onFailureSeen,
}: {
  ref: RefObject<HTMLButtonElement | null>
  state: SyncState
  /** How much of what is left of the painting is in, while some is not. */
  loading?: number
  /** The artist has asked again, and no sync has landed since. */
  retried: boolean
  /** The connection is back, and what was painted without it is not all sent. */
  reconnected: boolean
  unsynced: number
  historyOpen: boolean
  onToggleHistory(): void
  onRetry(): void
  /** The pointer, or else the keyboard, is at the icon of a failed sync. */
  onFailureSeen(byPointer: boolean): void
}) {
  const { Icon, className } = STATES[state]
  const failed = state === "failed"
  const syncing = state === "saving" && (retried || reconnected)
  const says = syncing
    ? reconnected && !retried && unsynced > 0
      ? `Syncing ${unsynced} ${unsynced === 1 ? "change" : "changes"}…`
      : "Syncing…"
    : failed && retried
      ? FAILED_AGAIN
      : STATES[state].says
  // An open history is closed by what opened it, whatever became of the sync.
  const retries = failed && !historyOpen
  /** The keyboard is what is at the icon, so the tooltip names its key. */
  const [byKeys, setByKeys] = useState(false)
  function look() {
    if (!failed || !button.current?.matches(":hover, :focus-visible")) return
    onFailureSeen(button.current.matches(":hover"))
  }
  // It can fail with the pointer or the focus still there from a retry.
  const lookAgain = useEffectEvent(look)
  useEffect(() => lookAgain(), [failed])
  /** Only words of its own, where the others name what a press opens first. */
  const alone = retries || syncing || state === "offline"
  return (
    <>
      {loading !== undefined && !historyOpen ? (
        <LoadingSlot
          ref={button}
          says={`Loading the rest of the painting · ${Math.floor(loading * 100)}%`}
        />
      ) : (
        <IconButton
          ref={button}
          label={
            retries
              ? `${says}${failed && retried ? "" : "."} Retry`
              : alone
                ? says
                : "Version history"
          }
          aria-label={alone && !retries ? "Version history" : undefined}
          // Beside the name where there is room for it, or else under it.
          shortcut={
            retries
              ? byKeys && <TipHint>Enter</TipHint>
              : !alone && <TipHint>{says}</TipHint>
          }
          // What it opened stands there.
          hushed={historyOpen}
          // A retry is answered in the same place (15x, 15y).
          stays={retries || syncing}
          side="bottom"
          align={alone ? "center" : "start"}
          tip={alone ? TIP : undefined}
          size="icon-lg"
          aria-pressed={retries ? undefined : historyOpen}
          aria-expanded={retries ? undefined : historyOpen}
          onClick={(event) => {
            // The second click of a double one was for the retry too, which
            // has changed what the button does by now.
            if (event.detail > 1) return
            if (retries) onRetry()
            else onToggleHistory()
          }}
          onPointerEnter={() => {
            setByKeys(false)
            look()
          }}
          onFocus={(event) => {
            setByKeys(event.currentTarget.matches(":focus-visible"))
            look()
          }}
        >
          <Icon className={className} />
        </IconButton>
      )}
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
