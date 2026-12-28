/**
 * Who has just signed out, for the sign-in page to say so and keep their
 * address (13w). In the tab's own storage, so it lasts no longer than the tab.
 */

const KEY = "velura.signed-out"

export function noteSignedOut(email: string): void {
  try {
    window.sessionStorage.setItem(KEY, email)
  } catch {
    // Storage blocked: the page opens as it does for anyone.
  }
}

export function signedOutAddress(): string | null {
  try {
    return window.sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function forgetSignedOut(): void {
  try {
    window.sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was kept.
  }
}
