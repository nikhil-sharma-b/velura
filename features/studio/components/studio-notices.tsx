import type { ReactNode } from "react"

import type { EngineSnapshot } from "@/engine"
import { cn } from "@/lib/utils"

const NOTICE = "raised pointer-events-auto rounded-xl px-4 py-2 text-label"

/**
 * What the artist has to be told whatever the edges are doing: they stand at
 * the top of the painting, under the bar of the tool in the hand if it has
 * one, and none of them hides with an edge.
 */
export function StudioNotices({
  bar,
  inLine = false,
  snapshot,
  openElsewhere,
  imageProblem,
}: {
  /** What the tool in the hand offers, or a version being looked at. */
  bar: ReactNode
  /** The bar stands in line with the top edge's controls at every width. */
  inLine?: boolean
  snapshot: Pick<EngineSnapshot, "loading" | "problem">
  /** Whether another tab or device currently has this same document open. */
  openElsewhere: boolean
  /** Why the last dropped or pasted image did not come in, if it did not. */
  imageProblem: string | null
}) {
  return (
    // Below the top edge's controls where the window is too narrow to sit
    // between them. A tool's bar and the box's fit from 1280 up, as the top
    // edge makes room for them.
    <div
      className={cn(
        "pointer-events-none absolute left-1/2 flex w-max max-w-[calc(100vw-3rem)] -translate-x-1/2 flex-col items-center gap-2",
        inLine
          ? "top-[calc(--spacing(4.5)+var(--rulers))]"
          : "top-[calc(--spacing(19)+var(--rulers))] min-[1280px]:has-data-studio-bar:top-[calc(--spacing(7)+var(--rulers))] min-[1440px]:top-[calc(--spacing(7)+var(--rulers))]"
      )}
    >
      {bar}
      {snapshot.loading && (
        <span
          data-testid="load-status"
          className="rounded-full raised px-3 py-1 text-meta text-ink-2"
        >
          Loading…
        </span>
      )}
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
