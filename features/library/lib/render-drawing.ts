import type { createEngine, Engine, RemoteIndex } from "@/engine"
import {
  type BlobStore,
  createLocalBlobStore,
  createMemoryBlobStore,
} from "@/engine/store/blob-store"

/** Long enough for any drawing; a device that never answers holds nothing up. */
const PATIENCE_MS = 10_000
/** A whole painting comes over the network before it can be drawn. */
const SENDING_PATIENCE_MS = 120_000

/** Reads only: looking at a drawing must not write it back. */
const readOnly = (blobs: BlobStore): BlobStore => ({
  ...blobs,
  put: async () => {},
  remove: async () => {},
  compareAndRemove: async () => false,
})

type EngineOptions = NonNullable<Parameters<typeof createEngine>[1]>

/**
 * Opens a painting in an engine of its own, out of sight and as the studio
 * would, asks it for something and puts it away again. Undefined where this
 * device cannot.
 */
async function withEngine<T>(
  options: Omit<EngineOptions, "history">,
  patience: number,
  ask: (engine: Engine) => Promise<T>
): Promise<T | undefined> {
  try {
    // Loaded on the first painting there is to draw, not with the library.
    const { createEngine, createMemorySpill } = await import("@/engine")
    const engine = createEngine(new OffscreenCanvas(1, 1), {
      ...options,
      // The history of a studio open in another tab is left alone.
      history: { spill: createMemorySpill() },
    })
    let timer: number | undefined
    try {
      return await Promise.race([
        (async () => {
          // With the whole painting in view every tile is read before it is
          // shown. One read after would be taken for a change to send.
          await engine.dispatch({
            type: "resize",
            width: 512,
            height: 512,
            devicePixelRatio: 1,
          })
          await engine.dispatch({ type: "initialize", frame: true })
          if (engine.getSnapshot().status !== "ready") return undefined
          // Its tiles may still be on their way.
          await new Promise<void>((resolve) => {
            const settled = () => !engine.getSnapshot().loading && resolve()
            engine.subscribe(settled)
            settled()
          })
          // What could not be read is not a picture of the painting.
          if (engine.getSnapshot().problem) return undefined
          return await ask(engine)
        })(),
        new Promise<undefined>((resolve) => {
          timer = window.setTimeout(resolve, patience)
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

/**
 * A picture of a drawing that is on this device alone, for its card while it
 * moves to the account and on it from then on.
 */
export async function renderDrawing(
  documentId: string
): Promise<Uint8Array | undefined> {
  return withEngine(
    {
      persistence: { documentId, blobs: readOnly(createLocalBlobStore()) },
    },
    PATIENCE_MS,
    (engine) => engine.documentPreview()
  )
}

/**
 * Sends the larger picture for a link made from the library, where no studio
 * has the painting open. It is drawn from the account's own copy, read into
 * memory: nothing on this device or of the painting is written.
 */
export async function sendSharedPicture(
  documentId: string,
  remote: RemoteIndex
): Promise<void> {
  const refuse = async () => {
    throw new Error("This painting is only being looked at.")
  }
  // Tiles alone say whether there is anything to draw. Blank paper is as sharp
  // from the preview, and opens with none of its own to draw it from.
  const rows = await remote.tileIndex().catch(() => [])
  if (rows.length === 0) return
  await withEngine(
    {
      persistence: { documentId, blobs: createMemoryBlobStore() },
      cloud: {
        remote: {
          ...remote,
          presignUploads: refuse,
          presignAssetUploads: refuse,
          presignPreviewUpload: undefined,
          commitPreview: undefined,
          commitFlush: refuse,
          commitVersionPicture: undefined,
        },
      },
    },
    SENDING_PATIENCE_MS,
    (engine) => engine.sendSharedPicture()
  )
}
