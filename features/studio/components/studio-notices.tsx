import { type ReactNode, useLayoutEffect, useRef, useState } from "react"

import type { EngineSnapshot } from "@/engine"
import { cn } from "@/lib/utils"

import { RULER_SIZE } from "./rulers-and-guides"

const NOTICE = "raised pointer-events-auto rounded-xl px-4 py-2 text-label"

/** Where the top edge's row begins, which the rulers move further in. */
const ROW_LEFT = 22
/** The least the pill and what stands at the middle are left apart. */
const CLEAR = 8

/**
 * Whether what stands at the middle of the top would be run into by the Drying
 * paused pill, which keeps its place after the pin. How far along that is
 * follows the title, so it is measured.
 */
function useRunInto(pill: HTMLElement | null, rulers: number) {
  const middle = useRef<HTMLDivElement>(null)
  const [runInto, setRunInto] = useState(false)
  useLayoutEffect(() => {
    const box = middle.current
    if (!pill || !box) return
    const measure = () => {
      const end = ROW_LEFT + rulers + pill.offsetLeft + pill.offsetWidth
      const begins = (window.innerWidth - box.offsetWidth) / 2
      setRunInto(box.offsetWidth > 0 && end + CLEAR > begins)
    }
    const observer = new ResizeObserver(measure)
    // What is at the middle, what is before the pill, and the window.
    for (const element of [
      box,
      pill.previousElementSibling,
      document.documentElement,
    ])
      if (element) observer.observe(element)
    measure()
    return () => {
      observer.disconnect()
      setRunInto(false)
    }
  }, [pill, rulers])
  return [middle, runInto] as const
}

/**
 * What the artist has to be told whatever the edges are doing: they stand at
 * the top of the painting, under the bar of the tool in the hand if it has
 * one, and none of them hides with an edge.
 */
export function StudioNotices({
  bar,
  inLine = false,
  synced,
  pill,
  snapshot,
  openElsewhere,
  imageProblem,
}: {
  /** What the tool in the hand offers, or a version being looked at. */
  bar: ReactNode
  /** The bar stands in line with the top edge's controls at every width. */
  inLine?: boolean
  /** Signed out, the top edge says so, and takes more of a narrow window. */
  synced: boolean
  /** The Drying paused pill, while it is up. */
  pill: HTMLElement | null
  snapshot: Pick<EngineSnapshot, "problem" | "rulersVisible">
  /** Whether another tab or device currently has this same document open. */
  openElsewhere: boolean
  /** Why the last dropped or pasted image did not come in, if it did not. */
  imageProblem: string | null
}) {
  const [middle, runInto] = useRunInto(
    pill,
    snapshot.rulersVisible ? RULER_SIZE : 0
  )
  return (
    // Below the top edge's controls where the window is too narrow to sit
    // between them, or the pill reaches this far. A tool's bar and the box's
    // fit from 1280 up, as the top edge makes room for them; signed out it
    // says too much for that under 1440.
    <div
      ref={middle}
      className={cn(
        "pointer-events-none absolute left-1/2 flex w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 flex-col items-center gap-2",
        runInto
          ? "top-[calc(--spacing(19)+var(--rulers))]"
          : inLine
            ? "top-[calc(--spacing(4.5)+var(--rulers))]"
            : cn(
                "top-[calc(--spacing(19)+var(--rulers))] min-[1440px]:top-[calc(--spacing(7)+var(--rulers))]",
                synced &&
                  "min-[1280px]:has-data-studio-bar:top-[calc(--spacing(7)+var(--rulers))]"
              )
      )}
    >
      {bar}
      {snapshot.problem && (
        <div
          role="alert"
          data-recovery-action={snapshot.problem.action}
          className={cn(NOTICE, "max-w-xl")}
        >
          {snapshot.problem.message}
        </div>
      )}
      {openElsewhere && (
        <div
          role="alert"
          data-testid="open-elsewhere-warning"
          className={cn(NOTICE, "pointer-events-none")}
        >
          Also open on another device — work here may conflict with it.
        </div>
      )}
      {imageProblem && (
        <div role="alert" className={NOTICE}>
          {imageProblem}
        </div>
      )}
    </div>
  )
}
