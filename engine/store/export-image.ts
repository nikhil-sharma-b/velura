import type { RenderedPixels } from "../index"

export type ImageExportOptions = (
  | { format: "png" }
  | { format: "jpeg"; quality: number }
) & {
  /** Times the document's own size, which it is without one. */
  scale?: number
}

/** What a document exported at `scale` measures, in whole pixels. */
export function exportSize(
  { width, height }: { width: number; height: number },
  scale: number
): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** The renderer's bytes as an image, sharing their memory. */
const imageOf = (pixels: RenderedPixels) =>
  new ImageData(
    new Uint8ClampedArray(
      pixels.data.buffer as ArrayBuffer,
      pixels.data.byteOffset,
      pixels.data.byteLength
    ),
    pixels.width,
    pixels.height,
    { colorSpace: pixels.colorSpace }
  )

function drawingSurface(width: number, height: number, pixels: RenderedPixels) {
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext("2d", { colorSpace: pixels.colorSpace })
  if (!context) throw new Error("A 2D canvas is required to export images.")
  return { canvas, context }
}

/**
 * Encodes the renderer's already display-transformed bytes without recolouring
 * them. `onDrawn` is called with the picture at its size and only the encoding
 * left to do.
 */
export async function encodeExportImage(
  pixels: RenderedPixels,
  options: ImageExportOptions,
  onDrawn?: () => void
): Promise<Blob> {
  if (
    options.format === "jpeg" &&
    (!Number.isFinite(options.quality) ||
      options.quality < 0.1 ||
      options.quality > 1)
  )
    throw new Error("JPEG quality must be between 10% and 100%.")
  const { width, height } = exportSize(pixels, options.scale ?? 1)
  const bitmap = await createImageBitmap(imageOf(pixels), {
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: "high",
  })
  try {
    const { canvas, context } = drawingSurface(width, height, pixels)
    context.drawImage(bitmap, 0, 0)
    onDrawn?.()
    return await canvas.convertToBlob({
      type: options.format === "png" ? "image/png" : "image/jpeg",
      ...(options.format === "jpeg" ? { quality: options.quality } : {}),
    })
  } finally {
    bitmap.close()
  }
}

/** A patch's side, which the blocks a JPEG is coded in divide evenly. */
const PATCH = 256
/** Patches across, and down: sixteen of them are a megapixel. */
const PATCHES = 4

/**
 * About how many bytes a JPEG would take, without encoding all of a large one:
 * patches from all over the picture are, and the rest is taken to be like them.
 */
export async function estimateJpegBytes(
  pixels: RenderedPixels,
  { quality, scale = 1 }: { quality: number; scale?: number }
): Promise<number> {
  const size = exportSize(pixels, scale)
  if (size.width * size.height <= (PATCH * PATCHES) ** 2)
    return (await encodeExportImage(pixels, { format: "jpeg", quality, scale }))
      .size
  const width = Math.min(PATCH, size.width)
  const height = Math.min(PATCH, size.height)
  // The same patches in the document, before it is scaled.
  const from = {
    width: Math.min(pixels.width, Math.round(width / scale)),
    height: Math.min(pixels.height, Math.round(height / scale)),
  }
  const along = (free: number, index: number) =>
    Math.round((free * index) / (PATCHES - 1))
  const image = imageOf(pixels)
  const { canvas, context } = drawingSurface(
    width * PATCHES,
    height * PATCHES,
    pixels
  )
  for (let row = 0; row < PATCHES; row++)
    for (let column = 0; column < PATCHES; column++) {
      const patch = await createImageBitmap(
        image,
        along(pixels.width - from.width, column),
        along(pixels.height - from.height, row),
        from.width,
        from.height,
        { resizeWidth: width, resizeHeight: height, resizeQuality: "high" }
      )
      context.drawImage(patch, column * width, row * height)
      patch.close()
    }
  const sample = await canvas.convertToBlob({ type: "image/jpeg", quality })
  return (
    (sample.size * size.width * size.height) / (canvas.width * canvas.height)
  )
}
