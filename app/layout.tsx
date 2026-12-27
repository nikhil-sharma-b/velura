import { Caveat, Geist_Mono, Inter } from "next/font/google"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { APP_NAME } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { Metadata } from "next"
import "./globals.css"

// One text family for the whole product, in two weights (DESIGN.md → Type).
const fontSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-sans",
})

// Margin notes only. Never used for anything the reader must not miss.
const fontAnnotate = Caveat({ subsets: ["latin"], variable: "--font-annotate" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: APP_NAME,
  description:
    "Velura is a web first drawing app that allows you to create stunning digital sktches.",
  // Next adds app/favicon.ico to these itself. The tab icons are listed because
  // a file name cannot say which theme an icon is for, and the Apple icon
  // because Next ignores app/apple-icon.png once `icons` is set.
  icons: {
    icon: ["light", "dark"].map((scheme) => ({
      url: `/icon-${scheme}.svg`,
      type: "image/svg+xml",
      media: `(prefers-color-scheme: ${scheme})`,
    })),
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        "font-sans",
        fontSans.variable,
        fontAnnotate.variable,
        fontMono.variable
      )}
    >
      <body>
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
