import { useSyncExternalStore } from "react"

const page = () => document.documentElement

function subscribe(changed: () => void) {
  const observer = new MutationObserver(changed)
  observer.observe(page(), { attributeFilter: ["class"] })
  return () => observer.disconnect()
}

/**
 * The theme the page is in, for what is drawn in its colours by script. Not
 * `useTheme`, whose value changes a moment before the class on the page does,
 * when a computed style still gives the old theme's.
 */
export const usePageTheme = () =>
  useSyncExternalStore(
    subscribe,
    () => (page().classList.contains("dark") ? "dark" : "light"),
    () => "light"
  )
