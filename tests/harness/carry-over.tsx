import { ConvexProvider, type ConvexReactClient } from "convex/react"
import { getFunctionName, type FunctionReference } from "convex/server"
import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { createLocalBlobStore } from "@/engine/store/blob-store"
import { createDocumentStore } from "@/engine/store/document-store"
import { AnonymousMigration } from "@/features/library/components/anonymous-migration"

/**
 * The library's first moment after signing in, for what this browser holds:
 * the moves to the account and what they say, with no library around them. The
 * account is a list of what it was asked to keep. With `?first=` in the
 * address it is the sign-in page's moment instead, which waits for that one
 * painting to go back to it.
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
    /** Textures the account has from an earlier visit; a test sets them. */
    accountTextures?: Record<string, unknown>[]
    answer(): void
    /** Drawings the account turns away, by their ids here. */
    refusedDrawings?: string[]
    /** Leaves a drawing with nothing on it on this device. */
    keepDrawing(id: string): Promise<void>
    /** What was said of the painting that is waited for: its id there, or null. */
    toldOfFirst: (string | null)[]
  }
}

window.accountCalls = []
window.toldOfFirst = []
window.keepDrawing = async (id) => {
  const layer = `layer-${id}`
  await createDocumentStore(createLocalBlobStore()).save(
    {
      version: 1,
      id,
      name: id,
      width: 256,
      height: 256,
      structure: {
        activeLayerId: layer,
        layers: [
          {
            kind: "raster",
            id: layer,
            name: "Paint Layer 1",
            blend: "normal",
            opacity: 1,
            visible: true,
            locked: false,
            clip: false,
          },
        ],
        paintingMask: false,
      },
      surfaces: [],
      updatedAt: 1,
    },
    async () => new Uint16Array()
  )
}
const first = new URLSearchParams(location.search).get("first") ?? undefined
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
    if (window.refusedDrawings?.includes(String(args.sourceId)))
      throw new Error("The account is out of reach.")
    const row = `row-${window.accountCalls.push({ name, args })}`
    if (window.heldBrush === brushName(args)) await answered
    return row
  },
  /** Asked for its textures, and which tiles it lacks: none to lack. */
  query: async (query: FunctionReference<"query">) =>
    getFunctionName(query) === "brushes:listTextures"
      ? (window.accountTextures ?? [])
      : [],
  /** Asked only where a drawing's picture goes; a test answers there. */
  action: async () => ({ url: "https://account.test/preview", key: "preview" }),
} as unknown as ConvexReactClient

createRoot(document.getElementById("library")!).render(
  <ThemeProvider>
    <ConvexProvider client={account}>
      <AnonymousMigration
        first={first}
        onFirst={(id) => window.toldOfFirst.push(id ?? null)}
      />
    </ConvexProvider>
    <Toaster />
  </ThemeProvider>
)
