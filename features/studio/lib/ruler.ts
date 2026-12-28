/**
 * Where a ruler's marks go (16). A ruler reads document pixels along one
 * screen edge; under a turned or flipped view that reading is still linear in
 * screen distance, so the host hands in "which document coordinate is at this
 * many CSS pixels along" and gets back the round values in view and where
 * each one sits.
 */

export type RulerTick = Readonly<{
  value: number
  at: number
  /** Whether it is a long mark with its number, or one of those between. */
  labelled: boolean
}>

/** How far apart a ruler's numbers aim to be, in CSS pixels. */
const SPACING = 100
/** Marks from one number to the next. */
const DIVISIONS = 5
/** The steps there are between a number and ten times it. */
const ROUND = [1, 1.6, 2, 2.5, 4, 5, 8]

/**
 * How many document pixels from one number to the next at `zoom` CSS pixels
 * per document pixel: whichever round step comes nearest the spacing. Whole
 * pixels, as a guide lies on nothing less.
 */
export function rulerStep(zoom: number): number {
  const wanted = SPACING / zoom
  const power = 10 ** Math.floor(Math.log10(wanted))
  const steps = [...ROUND, 10]
    .map((factor) => Math.round(factor * power * 1000) / 1000)
    .filter((step) => Number.isInteger(step))
  const off = (step: number) => Math.abs(Math.log(step / wanted))
  return steps.reduce((a, b) => (off(b) < off(a) ? b : a), steps[0] ?? 1)
}

export function rulerTicks(
  docAt: (screen: number) => number,
  length: number
): RulerTick[] {
  const origin = docAt(0)
  const slope = docAt(1) - origin
  if (!Number.isFinite(slope) || Math.abs(slope) < 1e-12) return []
  const step = rulerStep(1 / Math.abs(slope))
  const gap = step / DIVISIONS
  const end = origin + slope * length
  // A number runs on from its mark, so one just out of view still shows.
  const first = Math.ceil(Math.min(origin, end) / gap) - DIVISIONS
  const last = Math.floor(Math.max(origin, end) / gap) + DIVISIONS
  const ticks: RulerTick[] = []
  for (let n = first; n <= last; n++) {
    // `+ 0` folds a negative zero, which a label would print as "-0".
    const value = Number((n * gap).toPrecision(12)) + 0
    const at = Math.round(((value - origin) / slope) * 1000) / 1000 + 0
    if (at > -SPACING && at <= length)
      ticks.push({ value, at, labelled: n % DIVISIONS === 0 })
  }
  return ticks.sort((a, b) => a.at - b.at)
}

type Point = Readonly<{ x: number; y: number }>
type Box = Readonly<{
  left: number
  top: number
  right: number
  bottom: number
}>

/**
 * The part of the line through two points that lies in a box, or null where
 * it misses it. A guide has no ends, and one drawn far past the window would
 * have its dashes fall between pixels.
 */
export function lineAcross(
  a: Point,
  b: Point,
  box: Box
): readonly [Point, Point] | null {
  let from = -Infinity
  let to = Infinity
  for (const [start, step, low, high] of [
    [a.x, b.x - a.x, box.left, box.right],
    [a.y, b.y - a.y, box.top, box.bottom],
  ]) {
    if (Math.abs(step) < 1e-9) {
      if (start < low || start > high) return null
      continue
    }
    const ends = [(low - start) / step, (high - start) / step]
    from = Math.max(from, Math.min(...ends))
    to = Math.min(to, Math.max(...ends))
  }
  if (!(from <= to) || !Number.isFinite(from) || !Number.isFinite(to))
    return null
  const at = (t: number) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  })
  return [at(from), at(to)]
}
