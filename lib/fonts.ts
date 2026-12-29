import { Inter } from "next/font/google"

// One text family for the whole product, in two weights (DESIGN.md → Type).
// Here for the root layout and for the server error page, which replaces it.
export const fontSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-sans",
})
