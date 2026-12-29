import { ErrorBoundary } from "next/dist/client/components/error-boundary"
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime"
import {
  PathParamsContext,
  SearchParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime"
import { useMemo, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"

import DocumentError from "@/app/(cloud)/d/[documentId]/error"
import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CloudProvider } from "@/features/library/components/cloud-provider"
import { DocumentLibrary } from "@/features/library/components/document-library"
import { DocumentWorkspace } from "@/features/library/components/document-workspace"
import { SignInPanel } from "@/features/library/components/sign-in-panel"
import { AnonymousStudio } from "@/features/studio/components/anonymous-studio"

/**
 * The app's own screens at the app's own addresses, for what goes from one to
 * the next with an account. The app itself has one only where it was built
 * with a deployment's address, which CI's is not. vite.config.ts has this page at
 * each address, and a test answers for the account.
 */

const listeners = new Set<() => void>()
const go = (move: "pushState" | "replaceState") => (href: string) => {
  history[move](null, "", href)
  for (const tell of listeners) tell()
}
const router: AppRouterInstance = {
  bfcacheId: "",
  push: go("pushState"),
  replace: go("replaceState"),
  back: () => history.back(),
  forward: () => history.forward(),
  refresh: () => {},
  prefetch: () => {},
}

function Screen({ path }: { path: string }) {
  if (path === "/") return <AnonymousStudio />
  const [, documentId] = /^\/d\/(.+)$/.exec(path) ?? []
  return (
    <CloudProvider>
      {documentId ? (
        <PathParamsContext.Provider value={{ documentId }}>
          {/* As Next stands the route's `error.tsx` round its page. */}
          <ErrorBoundary errorComponent={DocumentError}>
            <DocumentWorkspace documentId={documentId} />
          </ErrorBoundary>
        </PathParamsContext.Provider>
      ) : path === "/signin" ? (
        <SignInPanel />
      ) : (
        <DocumentLibrary />
      )}
    </CloudProvider>
  )
}

function App() {
  const href = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      window.addEventListener("popstate", listener)
      return () => {
        listeners.delete(listener)
        window.removeEventListener("popstate", listener)
      }
    },
    () => location.href
  )
  const { pathname, searchParams } = useMemo(() => new URL(href), [href])
  return (
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={searchParams}>
        <Screen path={pathname} />
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>
  )
}

createRoot(document.getElementById("app")!).render(
  <ThemeProvider>
    <TooltipProvider>
      <App />
    </TooltipProvider>
    <Toaster />
  </ThemeProvider>
)
