"use client"

import type { ReactNode } from "react"

import { CurveEditor } from "@/components/ui/curve-editor"
import type { Curve, CurvePoint } from "@/engine/brush/curve"
import { curvePath } from "@/lib/curve-points"

/** How an input is shaped before it reaches a parameter. */
export function DynamicsCurve({
  low,
  high,
  ...curve
}: {
  label: string
  /** What the input's two ends are called, under the grid. */
  low: ReactNode
  high: ReactNode
  value: Curve
  onChange(curve: CurvePoint[]): void
}) {
  return (
    <CurveEditor width={280} room={{ x: 6, y: 8 }} diagonal {...curve}>
      {(reading) => (
        <div className="grid grid-cols-[1fr_auto_1fr] pb-3 text-meta text-ink-2">
          <span className="flex items-center gap-1.5">{low}</span>
          <span className="text-ink tabular-nums">{reading}</span>
          <span className="text-right">{high}</span>
        </div>
      )}
    </CurveEditor>
  )
}

/** A curve at a glance, on a mapping that is folded away. */
export function CurveThumb({ curve }: { curve: Curve }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 20"
      fill="none"
      className="h-5 w-10 shrink-0"
    >
      <rect
        x={0.5}
        y={0.5}
        width={39}
        height={19}
        rx={3}
        className="stroke-hairline"
      />
      <path
        d={curvePath(curve, 32, 12)}
        transform="translate(4 4)"
        className="stroke-ink"
      />
    </svg>
  )
}
