"use client"

import { useConvex, useQuery } from "convex/react"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

import { api } from "@/convex/_generated/api"
import { rulerPreference } from "@/features/studio/lib/ruler-preference"
import { edgePreference, edgesAmong } from "@/features/studio/lib/studio-edges"

import { keybindPreference } from "../hooks/use-keybind-overrides"
import { parseOverrides, type KeybindOverrides } from "../lib/overrides"
import { reportSettingsSync, settingsSync } from "../lib/settings-sync"

/** How long a change may wait for a connection before Settings says so. */
const PATIENCE_MS = 4_000

const PREFERENCES = [keybindPreference, rulerPreference, edgePreference]

/** The overrides in the plain shape a Convex argument takes. */
function mutable(overrides: KeybindOverrides): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(overrides).map(([id, chords]) => [id, [...chords]])
  )
}

/**
 * Keeps this device's shortcuts, rulers and pinned edges in step with the
 * account's, and says in Settings how that is going. Mounted only while signed
 * in. The device's copy is what the app reads, so it answers from the first
 * keystroke; the account's replaces it when the live query resolves, and again
 * whenever another session changes it.
 */
export function PreferencesSync() {
  const convex = useConvex()
  const remote = useQuery(api.preferences.get)
  const arrived = remote !== undefined

  useEffect(() => {
    // A change made before the account's own settings are known goes up only
    // from a copy of them: from anything else it would wipe out the rest.
    if (arrived || keybindPreference.ofAccount())
      keybindPreference.connect((overrides) =>
        convex.mutation(api.preferences.setKeybinds, {
          keybinds: mutable(overrides),
        })
      )
    if (arrived || rulerPreference.ofAccount())
      rulerPreference.connect((visible) =>
        convex.mutation(api.preferences.setRulersVisible, { visible })
      )
    if (arrived || edgePreference.ofAccount())
      edgePreference.connect((edges) =>
        convex.mutation(api.preferences.setPinnedEdges, { edges: [...edges] })
      )
    return () => {
      for (const preference of PREFERENCES) preference.connect(null)
    }
  }, [convex, arrived])

  const keybinds = keybindPreference.usePhase()
  const rulers = rulerPreference.usePhase()
  const edges = edgePreference.usePhase()

  // Again as each one settles: what came down while a change was on its way up
  // was passed over.
  useEffect(() => {
    // Undefined is still loading, and null an account with nothing stored.
    if (remote === undefined) return
    keybindPreference.settle(
      remote && parseOverrides(remote.keybinds),
      // Shortcuts made signed out join the account's, which win.
      async (local) =>
        parseOverrides(
          await convex.mutation(api.preferences.claimKeybinds, {
            keybinds: mutable(local),
          })
        )
    )
    rulerPreference.settle(remote?.rulersVisible ?? null)
    edgePreference.settle(
      remote?.pinnedEdges ? edgesAmong(remote.pinnedEdges) : null
    )
  }, [remote, convex, keybinds, rulers, edges])

  const connected = useSyncExternalStore(
    useCallback((tell) => convex.subscribeToConnectionState(tell), [convex]),
    () => convex.connectionState().isWebSocketConnected,
    () => true
  )
  const phases = [keybinds, rulers, edges]
  const waiting = !connected && phases.includes("sending")
  /** Which wait has gone on too long, by the tries there had been. */
  const [stalledAt, setStalledAt] = useState<number | null>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setStalledAt(tries), PATIENCE_MS)
    return () => {
      clearTimeout(timer)
      setStalledAt(null)
    }
  }, [waiting, tries])

  const sync = settingsSync({
    arrived,
    phases,
    stalled: waiting && stalledAt === tries,
  })
  const tryAgain = useCallback(() => {
    for (const preference of PREFERENCES) preference.retry()
    setTries((count) => count + 1)
  }, [setTries])

  // What was turned away goes again once the connection is back.
  useEffect(() => {
    if (connected) for (const preference of PREFERENCES) preference.retry()
  }, [connected])

  useEffect(() => reportSettingsSync({ sync, tryAgain }), [sync, tryAgain])
  useEffect(() => () => reportSettingsSync(null), [])
  return null
}
