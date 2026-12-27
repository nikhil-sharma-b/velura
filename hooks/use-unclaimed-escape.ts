import { useEffect, useEffectEvent } from "react"

/**
 * Acts on an Escape that nothing else had a use for. A dialog or a tool in the
 * middle of something is what the key is for first, so this waits until
 * everything else has heard it. `act` says whether it did anything, and one
 * Escape does one thing.
 */
export function useUnclaimedEscape(act: () => boolean, active = true) {
  const onEscape = useEffectEvent(act)
  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setTimeout(() => {
        if (!event.defaultPrevented && onEscape()) event.preventDefault()
      })
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [active])
}
