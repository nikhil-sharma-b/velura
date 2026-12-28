import type { ReactNode } from "react"
import { toast as sonner, type ExternalToast } from "sonner"

/** The id of "Signed in as …", for what follows it to take its place. */
export const SIGNED_IN_TOAST = "signed-in"

/** How long a toast stays: `--toast-stay` in app/globals.css. */
export const TOAST_STAY_MS = 4_000
/** Longer when it offers something to do about what it says. */
export const TOAST_WITH_ACTIONS_STAY_MS = 12_000

const stay = (options?: ExternalToast): ExternalToast | undefined =>
  options?.action || options?.cancel
    ? { duration: TOAST_WITH_ACTIONS_STAY_MS, ...options }
    : options

/**
 * What the app says in passing, at the foot of the window. An error stays
 * until it is dismissed, by a click on it or by Escape; anything else goes by
 * itself.
 */
export const toast = {
  success: (message: ReactNode, options?: ExternalToast) =>
    sonner.success(message, stay(options)),
  info: (message: ReactNode, options?: ExternalToast) =>
    sonner.info(message, stay(options)),
  error: (message: ReactNode, options?: ExternalToast) =>
    sonner.error(message, {
      duration: Infinity,
      closeButton: true,
      ...options,
    }),
  dismiss: sonner.dismiss,
}

/** Takes down every error still standing, and says whether there was one. */
export function dismissErrors(): boolean {
  const errors = sonner
    .getToasts()
    .filter((shown) => "type" in shown && shown.type === "error")
  for (const { id } of errors) sonner.dismiss(id)
  return errors.length > 0
}
