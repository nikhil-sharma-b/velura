import type { Point } from "./use-pointer-at"

/**
 * A square mark about a point, on whole pixels so that its 1 px line, drawn
 * inside its edge, is one. `reach` is half its width, less half that line.
 */
export const squareMark = ({ x, y }: Point, reach: number) =>
  `M${Math.round(x) - reach},${Math.round(y) - reach}h${2 * reach}v${2 * reach}h${-2 * reach}z`

/** The reach of a 6 px one: a corner of a polygon, or the start of a line. */
export const CORNER = 2.5
