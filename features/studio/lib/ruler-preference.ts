"use client"

import { createAccountPreference } from "@/features/commands/lib/account-preference"

/**
 * Whether the rulers are shown (08): an app preference, kept on this device so
 * they are as they were left from the first frame, and with the account.
 */
export const rulerPreference = createAccountPreference<boolean>({
  key: "velura.rulers",
  parse(stored) {
    try {
      return JSON.parse(stored ?? "false") === true
    } catch {
      return false
    }
  },
  format: (visible) => JSON.stringify(visible),
})

export const readRulersVisible = rulerPreference.read

/** Shows or hides the rulers from now on, here and, signed in, everywhere. */
export const writeRulersVisible = rulerPreference.write

/** The preference, kept current as it changes here or in another tab. */
export const useRulersVisible = rulerPreference.use
