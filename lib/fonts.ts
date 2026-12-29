import { Inter } from "next/font/google"
import localFont from "next/font/local"

// One text family for the whole product, in two weights (DESIGN.md → Type).
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-sans",
})

// The Latin cut above has no ⌘ ⇧ ⌥ ⌫ ↵ ← →, so the browser would take them
// from whatever typeface it found them in. These are Inter's own, a 4 KB cut
// from Google Fonts (`text=⌘⇧⌥⌫↵←→↑↓`, app/fonts/OFL.txt). A symbol that is
// added here is added to the file and to the range.
const keySymbols = localFont({
  src: "../app/fonts/inter-key-symbols.woff2",
  weight: "400 500",
  variable: "--font-key-symbols",
  // It has no letters, so it is never the face a line is measured by.
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+2190-2193, U+21B5, U+21E7, U+2318, U+2325, U+232B",
    },
  ],
})

// For the root layout and for the server error page, which replaces it.
export const fontVariables = `${inter.variable} ${keySymbols.variable}`
