/** What an outline does at the ends of its path, or `style` for either way. */
export type CapEnds = "butt" | "round" | "square" | "style"

/**
 * The classes a segmented control with pictures takes (DESIGN.md Components):
 * 58 high, the picture over the word, and the segment's own fill named for the
 * picture to draw on it.
 */
export const PICTURE_SEGMENTS =
  "*:h-13.5 *:flex-col *:gap-1 *:[--segment:var(--choice-track)] *:picked:[--segment:var(--choice-selected)]"

/**
 * A 12 px outline along a 24 px path, filled in the label's colour, with the
 * path as a thin line and its ends as rings in the segment's own fill.
 */
export function CapPicture({ ends }: { ends: CapEnds }) {
  const long = { x: 10, width: 36, y: 6, height: 12 }
  return (
    <span className="block h-6 w-14">
      <svg
        aria-hidden
        viewBox="0 0 56 24"
        className="size-full fill-current"
        data-ends={ends}
      >
        {ends === "round" && <rect {...long} rx={6} />}
        {ends === "square" && <rect {...long} />}
        {ends === "style" && (
          <>
            <rect {...long} opacity={0.25} />
            <rect {...long} rx={6} opacity={0.4} />
          </>
        )}
        {(ends === "butt" || ends === "style") && (
          <rect x={16} y={6} width={24} height={12} />
        )}
        <rect x={16} y={11.5} width={24} height={1} fill="var(--segment)" />
        {[16, 40].map((x) => (
          <circle
            key={x}
            cx={x}
            cy={12}
            r={2}
            fill="var(--segment)"
            stroke="currentColor"
          />
        ))}
      </svg>
    </span>
  )
}
