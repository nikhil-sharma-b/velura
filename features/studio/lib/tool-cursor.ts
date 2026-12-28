import type { SelectionMode, SelectionTool, Tool } from "@/engine"

const TIPPED = ["brush", "eraser", "smudge", "pressure"] as const

/**
 * Whether a tool marks with a tip that has a size. Its cursor is that size, a
 * ring drawn over the canvas (`SizeCursor`), with no pointer beside it.
 */
export const hasTip = (tool: Tool): tool is (typeof TIPPED)[number] =>
  (TIPPED as readonly Tool[]).includes(tool)

// The cursors here are drawn rather than imported: a data URI keeps the
// geometry and the hotspot in one place.

/**
 * A dot crossed through, and dimmed, in the middle of the ring: a blot brush
 * (fluid brushes 17) over paper with nothing wet on it, where a stroke would
 * take nothing up.
 */
export const NOTHING_WET_CURSOR = (() => {
  const size = 13
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" opacity="0.6"><circle cx="6.5" cy="6.5" r="4" stroke="#18181b" stroke-width="2.5" stroke-opacity="0.5"/><circle cx="6.5" cy="6.5" r="4" stroke="#fff" stroke-width="1"/><path d="M2 11L11 2" stroke="#18181b" stroke-width="2.5" stroke-opacity="0.5"/><path d="M2 11L11 2" stroke="#fff" stroke-width="1"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 6.5 6.5, not-allowed`
})()

const INK = "#18181b"

/** An SVG cursor of `body`, `size` square, with its hotspot at `x`, `y`. */
function svgCursor(body: string, size: number, x: number, y: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, crosshair`
}

/**
 * A line in ink edged with white, as Inkscape draws its cursors: strong on
 * the light paper most work is on, and still outlined over dark ink.
 */
const haloed = (d: string, width = 1.25) =>
  `<path d="${d}" stroke="#fff" stroke-width="${width + 2}"/><path d="${d}" stroke="${INK}" stroke-width="${width}"/>`

const ARROW = "M3 2v15l4-4 3 6 2.5-1.2-3-5.8H15z"

/** A thin cross, its centre the hotspot, with a badge of what it draws. */
function crossWith(badge: string) {
  return svgCursor(
    `${haloed("M8 1v5M8 10v5M1 8h5M10 8h5")}<g transform="translate(13 13)">${badge}</g>`,
    24,
    8,
    8
  )
}

/** A small filled outline for a badge: ink with a light edge. */
const badgeShape = (d: string) =>
  `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="1.25"/>`

/**
 * Each vector tool's own cursor, so the hand on the canvas says which tool
 * it holds, as Inkscape's do: arrows for picking, the nib for the pen, a
 * cross badged with its shape for each shape tool. Each hotspot is where
 * the tool acts.
 */
export const VECTOR_CURSORS = {
  objectSelect: svgCursor(
    `<path d="${ARROW}" fill="${INK}" stroke="#fff" stroke-width="1.25"/>`,
    20,
    3,
    2
  ),
  node: svgCursor(
    `<path d="${ARROW}" fill="#fff" stroke="${INK}" stroke-width="1.25"/><rect x="13.5" y="13.5" width="5" height="5" fill="${INK}" stroke="#fff" stroke-width="1"/>`,
    20,
    3,
    2
  ),
  // A fountain-pen nib held from below, as Figma's: the tip up to the left
  // where an arrow's would be, where the anchor lands. Ink edged white like
  // the arrows, its slit and breather hole cut through. The nib is drawn
  // tip down at the origin; scaled, turned and moved, its tip lands on 2, 2.
  pen: svgCursor(
    `<g transform="translate(9.69 9.69) rotate(135) scale(1.45)"><path d="M0 7.5L-3.6 0.5V-2.5L-1.8-6.5H1.8L3.6-2.5V0.5Z" fill="${INK}" stroke="#fff" stroke-width="0.9"/><path d="M0 6.6V0" stroke="#fff" stroke-width="0.7"/><circle cx="0" cy="-1" r="0.85" fill="#fff"/></g>`,
    20,
    2,
    2
  ),
  rectangle: crossWith(badgeShape("M0.5 0.5h8v6h-8z")),
  ellipse: crossWith(
    `<ellipse cx="4.5" cy="3.5" rx="4" ry="3" fill="#fff" stroke="${INK}" stroke-width="1.25"/>`
  ),
  line: crossWith(haloed("M0.5 7.5l8-7", 1.25)),
  polygon: crossWith(badgeShape("M4.5 0.5l4 3-1.5 4.5h-5L0.5 3.5z")),
} as const

/**
 * The light theme's ink and paper in both, as what a selection tool draws with,
 * cursor and path, is over the art.
 */
export const SELECTION_INK = "#1e1c19"
export const SELECTION_PAPER = "#fbf9f4"

/** A tool's own icon (Phosphor Light), with the point that acts at 0, 0. */
const selectionIcon = (d: string, size: number, x: number, y: number) =>
  `<path fill="${SELECTION_INK}" transform="translate(${-x} ${-y}) scale(${size / 256})" d="${d}"/>`

const CROSSHAIR =
  `<path stroke="${SELECTION_PAPER}" stroke-opacity="0.7" stroke-width="3" d="M-8 0H8M0-8V8"/>` +
  `<path stroke="${SELECTION_INK}" d="M-8 0H8M0-8V8"/>`

/**
 * What marks the spot, where its badge goes from there, and where the spot is
 * in the 32 px square that browsers draw a cursor of anywhere in the window.
 * The wand points with its tip and the lasso with the end of its rope; the
 * polygon stands off to the side, clear of the corner under it.
 */
const SELECTION_MARKS: Record<
  Exclude<SelectionTool, "moveSelection">,
  {
    mark: string
    badge: readonly [x: number, y: number]
    spot: readonly [x: number, y: number]
  }
> = {
  rectSelect: { mark: CROSSHAIR, badge: [14.3, 15], spot: [9, 9] },
  ellipseSelect: { mark: CROSSHAIR, badge: [14.3, 15], spot: [9, 9] },
  lasso: {
    mark: selectionIcon(
      "M204.68,61.63C184.11,49,156.88,42,128,42S71.89,49,51.32,61.63C29.83,74.85,18,92.73,18,112s11.83,37.13,33.32,50.35C70.45,174.1,95.35,181,122,181.85c0,.64,0,1.28,0,1.94,0,14.76-6.94,27.1-19.54,34.73-15.22,9.22-36,9.9-51.68,1.71a6,6,0,1,0-5.56,10.63A64.45,64.45,0,0,0,75,238a65.24,65.24,0,0,0,33.7-9.22c16.34-9.89,25.33-25.87,25.33-45,0-.65,0-1.29,0-1.94,26.65-.89,51.57-7.74,70.72-19.52C226.17,149.11,238,131.23,238,112S226.17,74.85,204.68,61.63Zm-140,94.46c5.32-12,17.2-15.07,26.48-13.87,12.28,1.6,24.64,10.67,29.08,27.55C99.73,168.81,80.48,164.08,64.72,156.09Zm133.67-4c-17.62,10.85-40.83,17.1-65.77,17.79a52.77,52.77,0,0,0-11.31-23.84,45.24,45.24,0,0,0-28.56-15.73c-16.89-2.2-31.49,5.54-38.41,19.68C38.61,139.37,30,126,30,112c0-14.93,9.8-29.18,27.61-40.13C76.32,60.34,101.32,54,128,54s51.68,6.34,70.39,17.85C216.2,82.8,226,97.05,226,112S216.2,141.16,198.39,152.11Z",
      24,
      3,
      21
    ),
    badge: [22, 3],
    spot: [4, 22],
  },
  polygonLasso: {
    mark: selectionIcon(
      "M229.23,50.78a30,30,0,0,0-42.44,0h0a29.82,29.82,0,0,0-5.56,7.69l-31.31-8.54A30,30,0,0,0,98.78,26.77h0A30.09,30.09,0,0,0,94.13,63.2L57.83,95.87a30.07,30.07,0,0,0-39.06,2.91h0a30,30,0,0,0,41.38,43.44l72.6,53.25a30,30,0,1,0,48.47-8.68,29.65,29.65,0,0,0-5.77-4.5l28.44-80.59A31.57,31.57,0,0,0,208,102a30,30,0,0,0,21.22-51.2Zm-122-15.52a18,18,0,1,1,0,25.46A18,18,0,0,1,107.27,35.26Zm-80,97.47a18,18,0,1,1,25.46,0A18,18,0,0,1,27.26,132.73Zm145.47,88a18,18,0,1,1,0-25.46A18,18,0,0,1,172.73,220.74Zm-8.61-42.43a30,30,0,0,0-24.27,7.48L67.24,132.54a30.14,30.14,0,0,0-1.38-27.75l36.3-32.67a30,30,0,0,0,44.62-10.61l31.31,8.54a30,30,0,0,0,8.7,23.16,30.47,30.47,0,0,0,5.78,4.51Zm56.62-93.59a18,18,0,1,1,0-25.46A18,18,0,0,1,220.74,84.72Z",
      20,
      -7,
      -5
    ),
    badge: [27.5, 27.5],
    spot: [1, 1],
  },
  magicWand: {
    mark: selectionIcon(
      "M246,152a6,6,0,0,1-6,6H222v18a6,6,0,0,1-12,0V158H192a6,6,0,0,1,0-12h18V128a6,6,0,0,1,12,0v18h18A6,6,0,0,1,246,152ZM56,70H74V88a6,6,0,0,0,12,0V70h18a6,6,0,0,0,0-12H86V40a6,6,0,0,0-12,0V58H56a6,6,0,0,0,0,12ZM184,194H174V184a6,6,0,0,0-12,0v10H152a6,6,0,0,0,0,12h10v10a6,6,0,0,0,12,0V206h10a6,6,0,0,0,0-12ZM217.9,78.59,78.58,217.9a14,14,0,0,1-19.8,0L38.09,197.21a14,14,0,0,1,0-19.8L177.41,38.1a14,14,0,0,1,19.8,0L217.9,58.79A14,14,0,0,1,217.9,78.59ZM167.51,112,144,88.49,46.58,185.9a2,2,0,0,0,0,2.83l20.69,20.68a2,2,0,0,0,2.82,0h0Zm41.9-44.73L188.73,46.59a2,2,0,0,0-2.83,0L152.48,80,176,103.52,209.41,70.1A2,2,0,0,0,209.41,67.27Z",
      20,
      16,
      4.5
    ),
    badge: [8.3, 18.5],
    spot: [17, 6],
  },
}

/** 13 px type drawn as lines, as a cursor has no fonts to set it in. */
const BADGES: Record<Exclude<SelectionMode, "replace">, string> = {
  add: "M-3.1 0H3.1M0-3.1V3.1",
  subtract: "M-3.1 0H3.1",
  intersect: "M-2.6-2.6L2.6 2.6M2.6-2.6L-2.6 2.6",
}

/**
 * A selection tool's cursor: what it draws with, and beside it what the shape
 * will do to the selection there is, unless it replaces it.
 */
export function selectionCursor(tool: SelectionTool, mode: SelectionMode) {
  if (tool === "moveSelection") return "move"
  const { mark, badge, spot } = SELECTION_MARKS[tool]
  const at = spot.join(" ")
  const badged =
    mode === "replace"
      ? ""
      : `<path stroke="${SELECTION_INK}" stroke-width="1.3" transform="translate(${badge.join(" ")})" d="${BADGES[mode]}"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none"><g transform="translate(${at})">${mark}${badged}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${at}, crosshair`
}
