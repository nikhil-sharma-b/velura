import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CanvasHost } from "@/features/studio/components/canvas-host"

import { createFakeBrushes, type FakeBrushes } from "./fake-brushes"
import { createFakeCloud, type FakeCloud } from "./fake-cloud"
import { createFakeDocument, type FakeDocument } from "./fake-document"
import { createFakePalettes, type FakePalettes } from "./fake-palettes"
import { createFakeShareLink, type FakeShareLink } from "./fake-share-link"

/**
 * The studio as a signed-in artist has it, on a document that syncs to the
 * fake cloud: no account, no Convex, and none of the app's routes. It is
 * wrapped as app/layout.tsx wraps every page, since the studio relies on that.
 */

declare global {
  interface Window {
    /** The cloud the page under test syncs to; the engine's tests set their own. */
    fakeCloud: FakeCloud
    /** The artist's palettes, on the account the harness stands in for. */
    fakePalettes: FakePalettes
    /** The artist's brushes of both kinds, on the same account. */
    fakeBrushes: FakeBrushes
    /** The document's row on it, which has its name. */
    fakeDocument: FakeDocument
    /** The unlisted link to it, which the library shows too. */
    fakeShareLink: FakeShareLink
    /** A picture to open behind, set by a test before the page loads. */
    openingPreview?: string
  }
}

/** `?size=2400x1500` opens a painting of that size instead. */
const [width, height] = (
  new URLSearchParams(location.search).get("size") ?? "1280x720"
)
  .split("x")
  .map(Number)
const documentSize = { width, height }
window.fakeCloud = createFakeCloud(documentSize)
/** `?unreachable` opens with the account out of reach. */
if (new URLSearchParams(location.search).has("unreachable"))
  window.fakeCloud.setUnreachable(true)
window.fakePalettes = createFakePalettes()
window.fakeBrushes = createFakeBrushes()
window.fakeDocument = createFakeDocument("Harness")
window.fakeShareLink = createFakeShareLink()

/** The library's dialog needs an account; this only shows that it was asked. */
function NewDocument({
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  onCloseAutoFocus(event: Event): void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle>New document</DialogTitle>
      </DialogContent>
    </Dialog>
  )
}

function Studio() {
  return (
    <CanvasHost
      documentId="studio-harness"
      documentName={window.fakeDocument.useName()}
      onRename={window.fakeDocument.rename}
      newDocumentDialog={NewDocument}
      shareLink={window.fakeShareLink.use()}
      documentSize={documentSize}
      libraryHref="/library"
      openingPreview={window.openingPreview}
      remote={window.fakeCloud.remote}
      palettes={window.fakePalettes.store}
      brushes={window.fakeBrushes.store}
      vectorBrushes={window.fakeBrushes.vectorStore}
    />
  )
}

createRoot(document.getElementById("studio")!).render(
  <ThemeProvider>
    <TooltipProvider>
      <Studio />
    </TooltipProvider>
    <Toaster />
  </ThemeProvider>
)
