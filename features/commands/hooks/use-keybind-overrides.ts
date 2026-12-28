"use client"

import { useMemo } from "react"

import { createAccountPreference } from "../lib/account-preference"
import {
  applyOverrides,
  parseOverrides,
  type KeybindOverrides,
} from "../lib/overrides"
import type { Registry } from "../lib/registry"

/**
 * The artist's keybind overrides. The device copy is written first, so a new
 * chord works this keystroke and not a round trip to the account later.
 */
export const keybindPreference = createAccountPreference<KeybindOverrides>({
  key: "velura.keybinds",
  parse(stored) {
    try {
      return parseOverrides(JSON.parse(stored ?? "{}"))
    } catch {
      return {}
    }
  },
  format: (overrides) =>
    Object.keys(overrides).length === 0 ? null : JSON.stringify(overrides),
})

/** Rebinds from now on, on this device and, signed in, everywhere. */
export const writeKeybindOverrides = keybindPreference.write

/** The artist's keybind overrides on this device, kept current as they change. */
export const useKeybindOverrides = keybindPreference.use

/** A registry with the artist's keybinds laid over its defaults. */
export function useBoundRegistry<Context>(
  defaults: Registry<Context>
): Registry<Context> {
  const overrides = useKeybindOverrides()
  return useMemo(
    () => applyOverrides(defaults, overrides),
    [defaults, overrides]
  )
}
