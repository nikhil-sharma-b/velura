"use client"

import { useEffect, useState } from "react"

import type { SelectionMode } from "@/engine"

type Modifiers = Pick<
  KeyboardEvent,
  "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>

/** As the engine reads them: Shift adds, Alt/Option subtracts, both intersect. */
export function heldMode(keys: Modifiers): SelectionMode | null {
  // A shortcut on its way, as ⇧⌘Z is, changes no selection.
  if (keys.ctrlKey || keys.metaKey) return null
  if (keys.shiftKey) return keys.altKey ? "intersect" : "add"
  return keys.altKey ? "subtract" : null
}

/**
 * The selection mode the keys held right now ask for, or null with none held.
 * The pointer says too, over the canvas, for a key let go in another window.
 */
export function useHeldMode(
  canvas: HTMLCanvasElement | null,
  active: boolean
): SelectionMode | null {
  const [held, setHeld] = useState<SelectionMode | null>(null)
  if (!active && held) setHeld(null)

  useEffect(() => {
    if (!canvas || !active) return
    const read = (event: KeyboardEvent | PointerEvent) =>
      setHeld(heldMode(event))
    const letGo = () => setHeld(null)
    window.addEventListener("keydown", read, true)
    window.addEventListener("keyup", read, true)
    window.addEventListener("blur", letGo)
    canvas.addEventListener("pointermove", read)
    return () => {
      window.removeEventListener("keydown", read, true)
      window.removeEventListener("keyup", read, true)
      window.removeEventListener("blur", letGo)
      canvas.removeEventListener("pointermove", read)
    }
  }, [canvas, active])

  return held
}
