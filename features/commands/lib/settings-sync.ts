"use client"

import { useSyncExternalStore } from "react"

import type { SendPhase } from "./account-preference"

/**
 * How the settings stand with the account, as the foot of the Settings dialog
 * says it (10e–10i): `device` is signed out, `loading` is an account whose
 * settings have not arrived.
 */
export type SettingsSync = "device" | "loading" | "saving" | "synced" | "failed"

/**
 * All of them as one. `stalled` is a change that has waited too long for a
 * connection: Convex holds it and sends it once there is one, and never says
 * that it can't.
 */
export function settingsSync({
  arrived,
  phases,
  stalled,
}: {
  arrived: boolean
  phases: readonly SendPhase[]
  stalled: boolean
}): SettingsSync {
  if (stalled || phases.includes("refused")) return "failed"
  if (!arrived) return "loading"
  return phases.includes("sending") ? "saving" : "synced"
}

type Report = Readonly<{ sync: SettingsSync; tryAgain(): void }>

const SIGNED_OUT: Report = { sync: "device", tryAgain: () => {} }
let report = SIGNED_OUT
const listeners = new Set<() => void>()

/**
 * `PreferencesSync` reports here, as it and the dialog are far apart; null
 * once it goes, with the account.
 */
export function reportSettingsSync(next: Report | null) {
  report = next ?? SIGNED_OUT
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function useSettingsSync(): Report {
  return useSyncExternalStore(
    subscribe,
    () => report,
    () => SIGNED_OUT
  )
}
