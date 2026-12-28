import { ConvexProvider, type ConvexReactClient } from "convex/react"
import { getFunctionName, type FunctionReference } from "convex/server"
import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"

/**
 * The library's first moment after signing in, for what this browser holds:
 * the moves to the account and what they say, with no library around them. The
 * account is a list of what it was asked to keep.
 */

type Call = { name: string; args: Record<string, unknown> }

declare global {
  interface Window {
    /** What has been asked of the account, in order. */
    accountCalls: Call[]
    /** Brushes the account turns away, by name; a test sets it beforehand. */
    refusedBrushes?: string[]
    /** A brush whose answer does not come until `answer` is called. */
    heldBrush?: string
    answer(): void
  }
}

window.accountCalls = []
const answered = new Promise<void>((resolve) => {
  window.answer = resolve
})

/** A brush is named by its row, or by its definition if it is a vector one. */
const brushName = ({ name, definition }: Call["args"]) =>
  String(name ?? (definition as { name?: string } | undefined)?.name)

const account = {
  async mutation(
    mutation: FunctionReference<"mutation">,
    args: Call["args"] = {}
  ) {
    const name = getFunctionName(mutation)
    if (window.refusedBrushes?.includes(brushName(args)))
      throw new Error("The account is out of reach.")
    const row = `row-${window.accountCalls.push({ name, args })}`
    if (window.heldBrush === brushName(args)) await answered
    return row
  },
} as unknown as ConvexReactClient

createRoot(document.getElementById("library")!).render(
  <ThemeProvider>
    <ConvexProvider client={account}>
      <AnonymousMigration />
    </ConvexProvider>
    <Toaster />
  </ThemeProvider>
)
