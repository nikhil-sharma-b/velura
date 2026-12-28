import { cn } from "@/lib/utils"

/*
 * Drawn on "Library — documents" (12f and 12h). Pictures only, for whoever can
 * see them: the words under each say the same.
 */

/** A blank sheet, a brush and an inkstone with vermilion in it. */
export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <Picture className={className}>
      <rect {...SHEET_SHADOW} className="fill-sage/24" />
      <rect {...SHEET} className="fill-paper-raised stroke-ink-2" />
      <Inkstone shadow="fill-sage/24" ink="fill-vermilion" />
      <Brush shadow="fill-sage/24" handle="fill-sage/55" tip="fill-ink" />
      <g className="fill-sage">
        <circle cx={221.33} cy={154.67} r={2.13} />
        <circle cx={213.33} cy={166.67} r={1.33} />
        <circle cx={294.67} cy={29.33} r={1.73} />
      </g>
      <circle cx={213.33} cy={58.67} r={1.73} className="fill-vermilion" />
    </Picture>
  )
}

/** The same with the sheet missing and the ink dried. */
export function FailedIllustration({ className }: { className?: string }) {
  return (
    <Picture className={className}>
      <rect {...SHEET} strokeDasharray="5 5" className="stroke-ink-2" />
      <Inkstone shadow="fill-hairline/70" ink="fill-paper" />
      <Brush
        shadow="fill-hairline/70"
        handle="fill-hairline"
        tip="fill-ink-2"
      />
      <g className="fill-hairline">
        <circle cx={221.33} cy={154.67} r={1.87} />
        <circle cx={213.33} cy={166.67} r={1.2} />
      </g>
    </Picture>
  )
}

function Picture({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 214"
      width={320}
      height={214}
      fill="none"
      strokeWidth={1.5}
      strokeLinecap="round"
      className={cn("pointer-events-none", className)}
    >
      {children}
    </svg>
  )
}

const SHEET = {
  width: 133.33,
  height: 170.67,
  rx: 2,
  transform: "translate(51.45 34.11) rotate(-6)",
}
const SHEET_SHADOW = {
  ...SHEET,
  transform: "translate(56.78 39.44) rotate(-6)",
}

function Inkstone({ shadow, ink }: { shadow: string; ink: string }) {
  const stone = { width: 58.67, height: 85.33, rx: 13.33 }
  return (
    <>
      <rect x={228} y={44} {...stone} className={shadow} />
      <rect
        x={222.67}
        y={38.67}
        {...stone}
        className="fill-hairline stroke-ink-2"
      />
      <rect
        x={232}
        y={48}
        width={40}
        height={29.33}
        rx={10.67}
        className={cn("stroke-ink-2", ink)}
      />
      <path d="M234.67 101.33q17.33 8 34.66 0" className="stroke-ink-2/50" />
    </>
  )
}

function Brush({
  shadow,
  handle,
  tip,
}: {
  shadow: string
  handle: string
  tip: string
}) {
  const shaft = { width: 74.4, height: 7.2, rx: 3.6 }
  return (
    <>
      <rect
        {...shaft}
        transform="translate(221.62 200.61) rotate(-35)"
        className={shadow}
      />
      <g transform="translate(216.61 199.72) rotate(-35)">
        <rect {...shaft} className={cn("stroke-ink-2", handle)} />
        <rect
          x={74.4}
          y={-0.6}
          width={10.8}
          height={8.4}
          rx={1.8}
          className="fill-ink-2"
        />
        <path
          d="M85.2 -0.24Q99.6 -1.2 114 3.6Q99.6 8.4 85.2 7.44Z"
          className={tip}
        />
        <circle cx={-3.6} cy={3.6} r={3} className="stroke-ink-2" />
      </g>
    </>
  )
}
