"use client"

import { ServerError } from "@/components/server-error"
import { ThemeProvider } from "@/components/theme-provider"
import { APP_NAME } from "@/lib/constants"
import { fontVariables } from "@/lib/fonts"
import { cn } from "@/lib/utils"
import "./globals.css"

/** Stands in place of the root layout, so it brings all that the page needs. */
export default function GlobalError({ retry }: { retry(): void }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans antialiased", fontVariables)}
    >
      <body>
        <title>{APP_NAME}</title>
        <ThemeProvider>
          <ServerError retry={retry} />
        </ThemeProvider>
      </body>
    </html>
  )
}
