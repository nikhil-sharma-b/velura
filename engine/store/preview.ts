import type { RenderedPixels } from "../index"

export const PREVIEW_MAX_EDGE = 512

export function previewSize(
  width: number,
  height: number
): { width: number; height: number } {
  const scale = Math.min(1, PREVIEW_MAX_EDGE / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * What the picture a share link serves fits in: the 880 × 692 the painting
 * hangs in at 1440 × 900 (14a), on a screen of twice the density.
 */
const SHARED_FITS = { width: 1760, height: 1384 }

/**
 * How large the picture a share link serves is: enough to hang sharp, and never
 * past the painting's own pixels. Null where the preview has as many already.
 */
export function sharedPictureSize(
  width: number,
  height: number
): { width: number; height: number } | null {
  const scale = Math.min(
    1,
    SHARED_FITS.width / width,
    SHARED_FITS.height / height
  )
  const size = {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
  const preview = previewSize(width, height)
  return size.width > preview.width || size.height > preview.height
    ? size
    : null
}

/** What a picture has to cover: 56 × 35 on a screen of twice the density. */
const PICTURE_COVERS = { width: 112, height: 70 }

/** How large a preview is as a picture: enough to fill its frame, and no more. */
export function pictureSize(
  width: number,
  height: number
): { width: number; height: number } {
  const scale = Math.min(
    1,
    Math.max(PICTURE_COVERS.width / width, PICTURE_COVERS.height / height)
  )
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * A preview as its version's row in the history has it. A JPEG, as a painting
 * has nothing clear in it and every browser can write one.
 */
export async function encodeVersionPicture(
  preview: Uint8Array
): Promise<Uint8Array> {
  const whole = await createImageBitmap(
    new Blob([preview as BlobPart], { type: "image/png" })
  )
  const size = pictureSize(whole.width, whole.height)
  const small = await createImageBitmap(whole, {
    resizeWidth: size.width,
    resizeHeight: size.height,
    resizeQuality: "high",
  })
  whole.close()
  const picture = new OffscreenCanvas(size.width, size.height)
  const context = picture.getContext("2d")
  if (!context) throw new Error("A 2D canvas is required for pictures.")
  context.drawImage(small, 0, 0)
  small.close()
  const blob = await picture.convertToBlob({ type: "image/jpeg", quality: 0.8 })
  return new Uint8Array(await blob.arrayBuffer())
}

/** Encodes display pixels without applying a second colour transform. */
export async function encodePreview(
  pixels: RenderedPixels
): Promise<Uint8Array> {
  return encodeAt(pixels, previewSize(pixels.width, pixels.height))
}

/** The same pixels for a share link, where that takes more than the preview. */
export async function encodeSharedPicture(
  pixels: RenderedPixels
): Promise<Uint8Array | undefined> {
  const size = sharedPictureSize(pixels.width, pixels.height)
  return size ? encodeAt(pixels, size) : undefined
}

async function encodeAt(
  pixels: RenderedPixels,
  size: { width: number; height: number }
): Promise<Uint8Array> {
  // Browser-managed bitmap creation and resize yield instead of painting a
  // document-sized 2D canvas on the main thread during a flush.
  const bitmap = await createImageBitmap(
    new ImageData(
      new Uint8ClampedArray(
        pixels.data.buffer as ArrayBuffer,
        pixels.data.byteOffset,
        pixels.data.byteLength
      ),
      pixels.width,
      pixels.height,
      { colorSpace: pixels.colorSpace }
    ),
    {
      resizeWidth: size.width,
      resizeHeight: size.height,
      resizeQuality: "high",
    }
  )
  const preview = new OffscreenCanvas(size.width, size.height)
  const previewContext = preview.getContext("2d", {
    colorSpace: pixels.colorSpace,
  })
  if (!previewContext) throw new Error("A 2D canvas is required for previews.")
  previewContext.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await preview.convertToBlob({ type: "image/png" })
  return new Uint8Array(await blob.arrayBuffer())
}
