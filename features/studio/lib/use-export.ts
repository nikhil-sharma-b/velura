"use client"

import { useEffect, useRef, useState } from "react"

import { type Engine, estimateJpegBytes, type RenderedPixels } from "@/engine"
import { toast } from "@/lib/toast"

import {
  download,
  EXPORT_FORMATS,
  EXPORT_SCALES,
  type ExportChoice,
  fileStem,
  makeExport,
} from "./export-file"

export type ExportState =
  | { is: "idle" }
  /** `percent` is of the file's own steps, not of the time it takes. */
  | { is: "running"; percent: number }
  | { is: "done"; bytes: number; warnings: readonly string[] }
  | { is: "failed"; message: string }

const IDLE: ExportState = { is: "idle" }

/**
 * One file at a time, from the card. It goes on with the card closed, so a
 * large painting can be painted on meanwhile, and stops with the studio.
 */
export function useExport(engine: Engine, cardOpen: boolean) {
  const [state, setState] = useState(IDLE)
  const running = useRef<AbortController | null>(null)
  useEffect(() => () => running.current?.abort(), [])
  const isOpen = useRef(cardOpen)
  useEffect(() => {
    isOpen.current = cardOpen
  }, [cardOpen])

  async function start(painting: string, choice: ExportChoice) {
    const abort = new AbortController()
    const { signal } = abort
    running.current = abort
    setState({ is: "running", percent: 0 })
    try {
      const { blob, warnings } = await makeExport(engine, choice, {
        signal,
        onProgress(share) {
          const percent = Math.floor(share * 100)
          // A backup takes a step for every tile, most of them no percent.
          setState((was) =>
            was.is === "running" && was.percent === percent
              ? was
              : { is: "running", percent }
          )
        },
      })
      if (signal.aborted) return
      const { extension } = EXPORT_FORMATS[choice.format]
      download(blob, fileStem(painting) + extension)
      setState({ is: "done", bytes: blob.size, warnings })
    } catch (error) {
      // Given up, what it was doing is nobody's any more.
      if (signal.aborted) return
      const message =
        (error instanceof Error && error.message) ||
        "The file could not be created."
      setState({ is: "failed", message })
      // Closed over it, the card cannot say so.
      if (!isOpen.current) toast.error(message, { id: "export" })
    }
  }

  return {
    state,
    start,
    cancel() {
      running.current?.abort()
      setState(IDLE)
    },
    /** What the last file came to is said until something else is wanted. */
    settle() {
      setState((was) => (was.is === "running" ? was : IDLE))
    },
  }
}

/** How long the choices rest before they are weighed. */
const SETTLED_MS = 150

/**
 * About what the JPEG chosen would weigh, or undefined until that is known.
 * The painting is read once, as a stroke on it closes the card.
 */
export function useJpegEstimate(
  engine: Pick<Engine, "readPixels">,
  { quality, scale }: Pick<ExportChoice, "quality" | "scale">
): number | undefined {
  const [bytes, setBytes] = useState<number>()
  const pixels = useRef<Promise<RenderedPixels> | null>(null)
  useEffect(() => {
    let current = true
    const timer = setTimeout(async () => {
      try {
        pixels.current ??= engine.readPixels()
        const next = await estimateJpegBytes(await pixels.current, {
          quality: quality / 100,
          scale: EXPORT_SCALES[scale],
        })
        if (current) setBytes(next)
      } catch {
        // Only a guess is missing; exporting says what is wrong.
        pixels.current = null
        if (current) setBytes(undefined)
      }
    }, SETTLED_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [engine, quality, scale])
  return bytes
}
