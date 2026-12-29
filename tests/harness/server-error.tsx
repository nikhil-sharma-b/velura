import { ErrorBoundary } from "next/dist/client/components/error-boundary"
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime"
import { use, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { AppShown, ServerError } from "@/components/server-error"
import { ThemeProvider } from "@/components/theme-provider"

/**
 * The server error page behind Next's own error boundary, round a page that
 * fails to render. A test says how each try ends.
 */

declare global {
  interface Window {
    /** Ends the try that is waiting. */
    finishTry(works: boolean): void
  }
}

/** Whether the page renders: not at first, and unknown while a try waits. */
let shows: boolean | Promise<boolean> = false
const listeners = new Set<() => void>()

/** What `retry` asks for again. */
const router = {
  refresh: () => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    shows = promise
    window.finishTry = resolve
    for (const tell of listeners) tell()
  },
} as AppRouterInstance

function Page() {
  const now = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => shows
  )
  if (!(typeof now === "boolean" ? now : use(now)))
    throw new Error("What went wrong, which no page says.")
  return (
    <main>
      <p>The page that failed</p>
      <AppShown />
      <button
        onClick={() => {
          shows = false
          for (const tell of listeners) tell()
        }}
      >
        Fail again
      </button>
    </main>
  )
}

createRoot(document.getElementById("app")!).render(
  <ThemeProvider>
    <AppRouterContext.Provider value={router}>
      <ErrorBoundary errorComponent={ServerError}>
        <Page />
      </ErrorBoundary>
    </AppRouterContext.Provider>
  </ThemeProvider>
)
