import type { SyncStatus } from "@/engine"

/**
 * What the sync slot shows. `waiting` is work this device has and the account
 * does not yet, with nothing wrong: it goes once the hand rests.
 */
export type SyncState = "saved" | "waiting" | "saving" | "offline" | "failed"

const STATES: Record<SyncStatus, SyncState> = {
  "fully-synced": "saved",
  "saved-locally": "waiting",
  syncing: "saving",
  failed: "failed",
}

/** Without a connection nothing else about the sync matters until it is back. */
export const syncState = (
  status: SyncStatus | null,
  online: boolean
): SyncState => (online ? STATES[status ?? "saved-locally"] : "offline")
