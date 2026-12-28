import { createRoot } from "react-dom/client"

import "@/app/globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SharedView } from "@/features/library/components/shared-view"

/**
 * The shared view on its own. The app's page asks its deployment on the server,
 * where a test cannot answer for it, so the test says what that would have:
 * the label in the address, and the picture by routing the request for it.
 */

const asked = new URLSearchParams(location.search)

createRoot(document.getElementById("app")!).render(
  <ThemeProvider>
    <SharedView
      name={asked.get("name")!}
      width={Number(asked.get("width"))}
      height={Number(asked.get("height"))}
      src="/shared-painting?v=1"
    />
  </ThemeProvider>
)
