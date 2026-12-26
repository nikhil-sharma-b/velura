import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { CanvasHost } from "@/features/studio/components/canvas-host"

import { createFakeCloud, type FakeCloud } from "./fake-cloud"

/**
 * The studio as a signed-in artist has it, on a document that syncs to the
 * fake cloud: no account, no Convex, and none of the app's routes.
 */

declare global {
  interface Window {
    /** The cloud the page under test syncs to; the engine's tests set their own. */
    fakeCloud: FakeCloud
  }
}

const documentSize = { width: 1280, height: 720 }
window.fakeCloud = createFakeCloud(documentSize)

createRoot(document.getElementById("studio")!).render(
  <CanvasHost
    documentId="studio-harness"
    documentName="Harness"
    documentSize={documentSize}
    libraryHref="/library"
    remote={window.fakeCloud.remote}
  />
)
