import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

const DURATIONS = [
  "edge-in",
  "edge-out",
  "tooltip",
  "popover-in",
  "popover-out",
  "toast",
]

/**
 * tailwind-merge taught the token names in app/globals.css that it cannot tell
 * apart by itself: it takes an unknown `text-…` for a colour, so a type role
 * would be dropped for the text colour beside it.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["page-title", "dialog-title", "body", "label", "meta"],
      shadow: ["dialog", "choice", "swatch"],
      ease: ["appear"],
    },
    classGroups: {
      duration: [{ duration: DURATIONS }],
      delay: [{ delay: ["edge", "tooltip"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
