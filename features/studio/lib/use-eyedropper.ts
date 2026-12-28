"use client"

import { useEffect, useRef, useState } from "react"

import {
  type Engine,
  type EngineSnapshot,
  samplesWithAlt,
  type Tool,
} from "@/engine"
import { toast } from "@/lib/toast"

/** How long a colour just picked fills the loupe before it goes. */
const PICKED_MS = 500

/** A press that picked, and its colour once that has been read. */
type Picked = Readonly<{ hex: string | null }>

export type Eyedropper = Readonly<{
  /** The next press on the canvas picks up its colour, and only that one. */
  armed: boolean
  /** A press on the canvas would pick up a colour, armed or by the held key. */
  over: boolean
  /** The colour being picked, and for a moment after. */
  picked: Picked | null
  arm(on: boolean): void
  /** The eyedropper's key went down, or was let go. */
  hold(on: boolean): void
}>

/**
 * The eyedropper: a held key, for as many colours as are pressed, or armed
 * from a button for one. The engine takes the presses, so that a pinch still
 * moves the view; this says when it should.
 */
export function useEyedropper(
  engine: Pick<Engine, "takeEyedropper"> | null,
  canvas: HTMLCanvasElement | null,
  {
    tool,
    previewingVersion,
  }: Pick<EngineSnapshot, "previewingVersion" | "tool">
): Eyedropper {
  const [held, setHeld] = useState(false)
  // ⌥ as the pointer has it: a field with the keyboard keeps the key from the
  // registry, and a press on the canvas picks with it all the same.
  const [altOver, setAltOver] = useState(false)
  // The tool it was taken up over: another tool taken up puts it down again.
  const [armedOver, setArmedOver] = useState<Tool | null>(null)
  // An earlier version on the canvas is only looked at.
  if (armedOver !== null && (armedOver !== tool || previewingVersion))
    setArmedOver(null)
  const armed = armedOver === tool
  const over =
    !previewingVersion && (armed || ((held || altOver) && samplesWithAlt(tool)))

  const [picked, setPicked] = useState<Picked | null>(null)
  useEffect(() => {
    if (!over || !engine) return
    return engine.takeEyedropper((color) => {
      const reading: Picked = { hex: null }
      // Unless another press or a stroke has come since.
      const settle = (to: Picked | null) =>
        setPicked((was) => (was === reading ? to : was))
      setArmedOver(null)
      setPicked(reading)
      color.then(
        ({ hex }) => settle({ hex }),
        () => {
          settle(null)
          toast.error("That colour could not be read. Try again.")
        }
      )
    })
  }, [over, engine])
  // The moment is from when the colour is there, however long it took to read.
  useEffect(() => {
    if (!picked?.hex) return
    const timer = window.setTimeout(() => setPicked(null), PICKED_MS)
    return () => window.clearTimeout(timer)
  }, [picked])

  // The key frees a shape from snapping while it is being drawn, and does
  // nothing to a stroke, so pressed during either it waits for the next press.
  const marking = useRef(false)
  const keyDown = useRef(false)
  useEffect(() => {
    if (!canvas || over) return
    const down = (event: PointerEvent) => {
      if (event.target !== canvas || !event.isPrimary) return
      marking.current = true
      setPicked(null)
    }
    window.addEventListener("pointerdown", down, true)
    return () => window.removeEventListener("pointerdown", down, true)
  }, [canvas, over])
  useEffect(() => {
    if (!canvas) return
    const up = (event: PointerEvent) => {
      if (!event.isPrimary || !marking.current) return
      marking.current = false
      if (keyDown.current) setHeld(true)
    }
    const look = (event: PointerEvent) => {
      if (!marking.current) setAltOver(event.altKey)
    }
    const release = (event: KeyboardEvent) => {
      if (event.key === "Alt") setAltOver(false)
    }
    const blur = () => setAltOver(false)
    window.addEventListener("pointerup", up, true)
    window.addEventListener("pointercancel", up, true)
    canvas.addEventListener("pointerenter", look)
    canvas.addEventListener("pointermove", look)
    window.addEventListener("keyup", release)
    window.addEventListener("blur", blur)
    return () => {
      window.removeEventListener("pointerup", up, true)
      window.removeEventListener("pointercancel", up, true)
      canvas.removeEventListener("pointerenter", look)
      canvas.removeEventListener("pointermove", look)
      window.removeEventListener("keyup", release)
      window.removeEventListener("blur", blur)
    }
  }, [canvas])

  useEffect(() => {
    if (!armed) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      setArmedOver(null)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [armed])

  return {
    armed,
    over,
    picked,
    arm: (on) => setArmedOver(on ? tool : null),
    hold: (on) => {
      keyDown.current = on
      setHeld(on && !marking.current)
    },
  }
}
