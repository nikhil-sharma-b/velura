import { type BlobStore, createLocalBlobStore } from "@/engine/store/blob-store"

/** Long enough for any drawing; a device that never answers holds nothing up. */
const PATIENCE_MS = 10_000

/** Reads only: looking at a drawing must not write it back. */
const readOnly = (blobs: BlobStore): BlobStore => ({
  ...blobs,
  put: async () => {},
  remove: async () => {},
  compareAndRemove: async () => false,
})

/**
 * A picture of a drawing that is on this device alone, for its card while it
 * moves to the account and on it from then on: an engine of its own opens it
 * out of sight, as the studio would, and is put away again. Undefined where
 * this device cannot draw it.
 */
export async function renderDrawing(
  documentId: string
): Promise<Uint8Array | undefined> {
  try {
    // Loaded on the first drawing there is to move, not with the library.
    const { createEngine, createMemorySpill } = await import("@/engine")
    const engine = createEngine(new OffscreenCanvas(1, 1), {
      persistence: { documentId, blobs: readOnly(createLocalBlobStore()) },
      // The history of a studio open in another tab is left alone.
      history: { spill: createMemorySpill() },
    })
    let timer: number | undefined
    try {
      return await Promise.race([
        (async () => {
          await engine.dispatch({ type: "initialize" })
          if (engine.getSnapshot().status !== "ready") return undefined
          // Its tiles may still be coming off the disk.
          await new Promise<void>((resolve) => {
            const settled = () => !engine.getSnapshot().loading && resolve()
            engine.subscribe(settled)
            settled()
          })
          // What could not be read is not a picture of the drawing.
          if (engine.getSnapshot().problem) return undefined
          return await engine.documentPreview()
        })(),
        new Promise<undefined>((resolve) => {
          timer = window.setTimeout(resolve, PATIENCE_MS)
        }),
      ])
    } finally {
      clearTimeout(timer)
      engine.dispose()
    }
  } catch {
    return undefined
  }
}
