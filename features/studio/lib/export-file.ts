import { DEFAULT_DOCUMENT_NAME, MAX_CANVAS_SIZE } from "@/convex/lib/documents"
import {
  countSteps,
  encodeExportImage,
  type Engine,
  exportSize,
  type ExportWatch,
} from "@/engine"

export type ExportFormat = "png" | "jpeg" | "svg" | "velura"

export const EXPORT_FORMATS: Readonly<
  Record<ExportFormat, { name: string; description: string; extension: string }>
> = {
  png: {
    name: "PNG",
    description: "Full size, keeps transparency",
    extension: ".png",
  },
  jpeg: {
    name: "JPEG",
    description: "Smaller file, for sharing",
    extension: ".jpg",
  },
  svg: {
    name: "SVG",
    description: "Shapes stay sharp at any size",
    extension: ".svg",
  },
  velura: {
    name: "Velura backup",
    description: "Every layer, editable later",
    extension: ".velura",
  },
}

/** Times the painting's own size, by what the card calls it. */
export const EXPORT_SCALES = { "½×": 0.5, "1×": 1, "2×": 2 } as const
export type ExportScale = keyof typeof EXPORT_SCALES

/** Everything the card asks. What a format has no use for, it leaves alone. */
export type ExportChoice = {
  format: ExportFormat
  scale: ExportScale
  /** Of a JPEG, in percent. */
  quality: number
  /** What becomes of paint in an SVG. */
  raster: "embed" | "omit"
  /** Whether an SVG's strokes keep the brush they were made with. */
  brushData: boolean
}

export const FIRST_CHOICE: ExportChoice = {
  format: "png",
  scale: "1×",
  quality: 85,
  raster: "embed",
  brushData: false,
}

/** Whether a picture this large is one Velura makes: a canvas's own limit. */
export const fitsCanvas = (size: { width: number; height: number }) =>
  Math.max(size.width, size.height) <= MAX_CANVAS_SIZE

/**
 * What one system or another won't have in a file's name, and a first dot,
 * which would hide the file.
 */
const UNFIT = /^\.|[\\/:*?"<>|\p{Cc}]/gu

/** The painting's name as a file can have it, before its extension. */
export const fileStem = (name: string) =>
  name.trim().replace(UNFIT, "-") || DEFAULT_DOCUMENT_NAME

/** How large a file is, as the system's own windows would say it. */
export function fileSize(bytes: number): string {
  const kilobytes = Math.max(1, Math.round(bytes / 1000))
  return kilobytes < 1000
    ? `${kilobytes} KB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`
}

export type ExportedFile = {
  blob: Blob
  /** What the format could not keep of the painting. */
  warnings: readonly string[]
}

/** Makes the file that was chosen, of the painting once it is dry. */
export async function makeExport(
  engine: Pick<
    Engine,
    "dispatch" | "exportDocument" | "exportSvg" | "readPixels"
  >,
  { format, scale, quality, raster, brushData }: ExportChoice,
  watch: ExportWatch
): Promise<ExportedFile> {
  if (format === "svg") {
    const { svg, warnings } = await engine.exportSvg(
      { raster, brushData },
      watch
    )
    return { blob: new Blob([svg], { type: "image/svg+xml" }), warnings }
  }
  if (format === "velura") {
    const bytes = await engine.exportDocument(watch)
    const blob = new Blob([bytes as BlobPart], { type: "application/x-velura" })
    return { blob, warnings: [] }
  }
  // Read, drawn at its size, and encoded.
  const step = countSteps(3, watch)
  // `readPixels` leaves wet paint wet, and an image is of the dried picture.
  await engine.dispatch({ type: "dryNow" })
  const pixels = await engine.readPixels()
  step()
  const times = EXPORT_SCALES[scale]
  const blob = await encodeExportImage(
    pixels,
    format === "png"
      ? { format, scale: times }
      : { format, scale: times, quality: quality / 100 },
    step
  )
  step()
  return { blob, warnings: [] }
}

/** What the painting measures at a scale. */
export const sizeAt = (
  size: { width: number; height: number },
  scale: ExportScale
) => exportSize(size, EXPORT_SCALES[scale])

/** Has the browser save a file, as a click on a link to it would. */
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
