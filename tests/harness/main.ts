import { wetDepositionProbe } from "./wet-deposition-probe"
import { wetDabProbe } from "./wet-dab-probe"
import { mixPaintProbe } from "./pigment-probe"
import { openBlendProbe, type BlendProbe } from "./blend-probe"
import { smearProbe } from "./smudge-probe"
import { createFakeCloud } from "./fake-cloud"
import {
  buildLayerStack,
  clientMapper,
  describeEnvironment,
  markActiveLayer,
  runBenchmark,
  runFluidStepBenchmark,
  runNavigationBenchmark,
  runVectorBenchmark,
  type FluidStepResult,
  type NavigationRunResult,
  type RunResult,
  type VectorRunResult,
} from "../../bench/driver"
import type { VectorWorkloadOptions } from "../../bench/vector-workload"
import type { WorkloadOptions } from "../../bench/workload"
import { BRUSH_COLOR, BRUSH_FEATHER } from "../../engine/brush/round-brush"
import {
  createTextureLibrary,
  type GrayscaleTexture,
} from "../../engine/brush/texture"
import { BACKGROUND } from "../../engine/doc/scene"
import { decodeFloat16 } from "../../engine/doc/float16"
import { createRenderer, type StrokeMode } from "../../engine/gpu/renderer"
import { STAMP_STRIDE } from "../../engine/gpu/stamp-instance"
import { createEngine, type Engine } from "../../engine"
import { createLocalBlobStore } from "../../engine/store/blob-store"
import { createDocumentStore } from "../../engine/store/document-store"
import { createCanvasImageCodec } from "../../engine/doc/image-codec"
import { encodePreview } from "../../engine/store/preview"
import { encodeExportImage } from "../../engine/store/export-image"

type EngineOptions = Parameters<typeof createEngine>[1]

/** One dab, as a test writes it. Everything past opacity has a neutral default. */
type Dab = {
  x: number
  y: number
  radius: number
  opacity: number
  angle?: number
  roundness?: number
  tipFrame?: number
  grainDepth?: number
  hue?: number
  saturation?: number
  lightness?: number
}

/**
 * The renderer's stroke buffer, driven directly. Discarding stamps has no
 * pointer gesture behind it — it is what prediction (D26) will call — so the
 * tests reach the seam through this rather than through a pen.
 */
type StrokeBufferProbe = {
  beginStroke(
    accumulation: "coverage" | "buildup",
    opacity: number,
    mode?: StrokeMode
  ): void
  /** The tip texture, by id, or null for the procedural disc. */
  registerTip(id: string, texture: GrayscaleTexture): void
  setTip(id: string | null): void
  /**
   * The paper, by id, with the tile scale, how hard it bites, and how much of
   * it travels with the brush instead of staying on the canvas.
   */
  setGrain(
    id: string | null,
    scale: number,
    depth: number,
    movement?: number
  ): void
  stamp(dabs: Dab[]): void
  discardStamps(count: number): boolean
  endStroke(): void
  present(): void
  /** Premultiplied linear pixels from the probe layer, before presentation. */
  readLayerPixel(x: number, y: number): Promise<number[]>
}

declare global {
  interface Window {
    mixPaintProbe: typeof mixPaintProbe
    openBlendProbe: typeof openBlendProbe
    blendProbe: BlendProbe
    wetDepositionProbe: typeof wetDepositionProbe
    wetDabProbe: typeof wetDabProbe
    smearProbe: typeof smearProbe
    engine: Engine
    /** A fresh engine on the same canvas, optionally with a small history. */
    remountEngine(options?: EngineOptions): void
    /** Snapshot notifications counted by the stroke tests. */
    strokeNotifications: number
    openStrokeBufferProbe(width: number, height: number): Promise<void>
    probe: StrokeBufferProbe
    /** The performance benchmark (D30), driven by `bench/run.ts`. */
    runBenchmark(options: WorkloadOptions): Promise<RunResult>
    /** A step of the fluid simulation over a flooded document (fluid brushes 13). */
    runFluidStepBenchmark(
      size: { width: number; height: number },
      rounds?: { steps: number; count: number },
      /** Every body of the flood held, drying paused (fluid brushes 18). */
      held?: boolean,
      steep?: boolean,
      experiment?: { reach: boolean; diameter: number }
    ): Promise<FluidStepResult>
    /** Re-rasterising a vector layer of many paths (19). */
    runVectorBenchmark(options: VectorWorkloadOptions): Promise<VectorRunResult>
    /** Panning and zooming a stack, its caches rebuilt each step (sharp-zoom 01). */
    runNavigationBenchmark(options: {
      width: number
      height: number
      layers: number
    }): Promise<NavigationRunResult>
    describeEnvironment: typeof describeEnvironment
    /** A document of `count` layers, each holding a mark, for the compositor tests. */
    buildLayerStack(count: number): Promise<void>
    /** One short mark on whichever layer is active. */
    markActiveLayer(): Promise<void>
    /** A `RemoteIndex` backed by memory instead of Convex/R2, for 17/18 tests. */
    createFakeCloud: typeof createFakeCloud
    /** How many tiles a document's local manifest names, total, for 18's tests. */
    /** How many times a placed image's original has been decoded. */
    imageDecodes: number
    tileCountFor(documentId: string): Promise<number>
    /** When this device last saved a stored document. */
    savedAtFor(documentId: string): Promise<number | undefined>
    /** The tiles a stored document names, one string to compare them by. */
    savedTilesFor(documentId: string): Promise<string>
    /** Simulates one locally lost tile while leaving its manifest and cloud row intact. */
    forgetFirstLocalTile(documentId: string): Promise<void>
    /** Top-level layers in the document this device has stored. */
    layerCountFor(documentId: string): Promise<number>
    /** The placement a stored document holds for its first placed image. */
    storedPlacement(documentId: string): Promise<unknown>
    /**
     * Rewrites a stored manifest so its tree no longer names `layerId` while
     * its tiles stay listed: pixels on disk that no layer will load into.
     */
    strandLayer(documentId: string, layerId: string): Promise<void>
    createLocalBlobStore: typeof createLocalBlobStore
    encodePreview: typeof encodePreview
    encodeExportImage: typeof encodeExportImage
  }
}

window.mixPaintProbe = mixPaintProbe

window.createLocalBlobStore = createLocalBlobStore

window.storedPlacement = async (documentId) => {
  const store = createDocumentStore(createLocalBlobStore())
  const manifest = await store.load(documentId)
  const found = manifest?.structure.layers.find((node) => node.placed)
  return found?.placed?.placement ?? null
}

window.savedAtFor = async (documentId) => {
  const store = createDocumentStore(createLocalBlobStore())
  return (await store.load(documentId))?.updatedAt
}

window.savedTilesFor = async (documentId) => {
  const store = createDocumentStore(createLocalBlobStore())
  const manifest = await store.load(documentId)
  return (manifest?.surfaces ?? [])
    .flatMap(({ surfaceId, tiles }) =>
      tiles.map(({ x, y, hash }) => `${surfaceId}:${x},${y}:${hash}`)
    )
    .sort()
    .join()
}

window.tileCountFor = async (documentId) => {
  const store = createDocumentStore(createLocalBlobStore())
  const manifest = await store.load(documentId)
  return (
    manifest?.surfaces.reduce(
      (sum, surface) => sum + surface.tiles.length,
      0
    ) ?? 0
  )
}

window.forgetFirstLocalTile = async (documentId) => {
  const blobs = createLocalBlobStore()
  const manifest = await createDocumentStore(blobs).load(documentId)
  const hash = manifest?.surfaces.flatMap((surface) => surface.tiles)[0]?.hash
  if (!hash) throw new Error(`No tile in ${documentId}`)
  await blobs.remove(`tiles/${hash}`)
  // Stand in for an offline local edit after the last successful cloud flush.
  await blobs.put(
    `documents/${documentId}`,
    new TextEncoder().encode(
      JSON.stringify({ ...manifest, updatedAt: Date.now() + 10_000 })
    )
  )
}

window.layerCountFor = async (documentId) => {
  const store = createDocumentStore(createLocalBlobStore())
  const manifest = await store.load(documentId)
  return manifest?.structure.layers.length ?? 0
}

window.strandLayer = async (documentId, layerId) => {
  const store = createDocumentStore(createLocalBlobStore())
  const manifest = await store.load(documentId)
  if (!manifest) throw new Error(`No document ${documentId} is stored.`)
  const layers = manifest.structure.layers.filter((node) => node.id !== layerId)
  await store.save(
    {
      ...manifest,
      structure: { ...manifest.structure, layers, activeLayerId: layers[0].id },
    },
    // Every tile the manifest names is already on the device.
    async (hash) => {
      throw new Error(`Tile ${hash} should already be stored.`)
    }
  )
}

window.encodeExportImage = encodeExportImage

window.createFakeCloud = createFakeCloud
window.openBlendProbe = openBlendProbe
window.wetDepositionProbe = wetDepositionProbe
window.wetDabProbe = wetDabProbe
window.smearProbe = smearProbe
window.encodePreview = encodePreview

const canvas = document.querySelector("canvas")!
window.engine = createEngine(canvas, { testScene: true })

window.remountEngine = (options) => {
  window.engine.dispose()
  // How many times a placed image's file has been decoded. A drag decodes
  // once however many adjustments it takes (06), and this is what says so.
  window.imageDecodes = 0
  const codec = createCanvasImageCodec()
  window.engine = createEngine(canvas, {
    testScene: true,
    ...options,
    imageCodec: {
      ...codec,
      async open(asset) {
        window.imageDecodes++
        return await codec.open(asset)
      },
    },
  })
}

window.runBenchmark = (options) => {
  // A window smaller than the document needs the document's size up front:
  // without it, the first resize makes a document the size of the window.
  if (options.viewport || options.fluid?.experimentalReach !== undefined)
    window.remountEngine({
      documentSize: { width: options.width, height: options.height },
      experimentalFluidReach: options.fluid?.experimentalReach,
    })
  return runBenchmark(window.engine, canvas, options)
}
window.runFluidStepBenchmark = (size, rounds, held, steep, experiment) => {
  window.remountEngine({
    manualFluidClock: true,
    documentSize: size,
    experimentalFluidReach: experiment?.reach,
  })
  return runFluidStepBenchmark(
    window.engine,
    canvas,
    size,
    rounds,
    held,
    steep,
    experiment?.diameter
  )
}
window.runVectorBenchmark = (options) =>
  runVectorBenchmark(window.engine, canvas, options)
window.runNavigationBenchmark = (options) =>
  runNavigationBenchmark(window.engine, canvas, options)
window.describeEnvironment = describeEnvironment
// The same pen the benchmark uses, so the compositor's tests and its
// measurements are driving one routine rather than two that resemble each other.
window.buildLayerStack = (count) =>
  buildLayerStack(window.engine, canvas, count)
window.markActiveLayer = () =>
  markActiveLayer(canvas, { x: 20, y: 20 }, clientMapper(canvas))

window.openStrokeBufferProbe = async (width, height) => {
  // Created on demand rather than sitting in the page: the other tests locate
  // the engine's canvas by tag, and a second one would make that ambiguous.
  const surface =
    (document.getElementById("probe") as HTMLCanvasElement | null) ??
    document.body.appendChild(document.createElement("canvas"))
  surface.id = "probe"
  surface.width = width
  surface.height = height
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter!.requestDevice()
  const context = surface.getContext("webgpu")!
  const format = navigator.gpu.getPreferredCanvasFormat()
  context.configure({ device, format, alphaMode: "opaque" })
  const renderer = createRenderer(device, {
    // Pinned to sRGB: a golden image has to mean the same thing on every
    // machine that runs it, whatever the display can show.
    format,
    outputColorSpace: "srgb",
    background: BACKGROUND,
    ink: BRUSH_COLOR,
    feather: BRUSH_FEATHER,
  })
  renderer.resize(width, height)
  // The probe drives the stroke path alone, so its document is one empty layer
  // — enough for the compositor to have somewhere to put the mark.
  renderer.setComposition({
    below: [],
    active: { id: "probe", opacity: 1, blend: "normal", clip: false },
    above: [],
  })
  const instances = new Float32Array(1024 * STAMP_STRIDE)
  const textures = createTextureLibrary()
  const texture = (id: string) => {
    const found = textures.get(id)
    if (!found) throw new Error(`No texture is registered as ${id}.`)
    return found
  }
  window.probe = {
    beginStroke: (accumulation, opacity, mode = "paint") =>
      renderer.beginStroke({ accumulation, opacity, mode }),
    registerTip: (id, texture) => textures.register(id, texture),
    setTip: (id) => renderer.setTip(id ? texture(id) : null),
    setGrain: (id, scale, depth, movement = 0) =>
      renderer.setGrain(id ? texture(id) : null, { scale, depth, movement }),
    stamp(dabs) {
      dabs.forEach((dab, i) => {
        instances.set(
          [
            dab.x,
            dab.y,
            dab.radius,
            dab.opacity,
            dab.angle ?? 0,
            dab.roundness ?? 1,
            dab.grainDepth ?? 1,
            dab.hue ?? 0,
            dab.saturation ?? 0,
            dab.lightness ?? 0,
            dab.tipFrame ?? 0,
          ],
          i * STAMP_STRIDE
        )
      })
      renderer.stamp(instances, dabs.length)
    },
    discardStamps: (count) => renderer.discardStamps(count),
    endStroke: () => renderer.endStroke(),
    present: () => renderer.render(context.getCurrentTexture().createView()),
    async readLayerPixel(x, y) {
      const tile = (await renderer.readTiles("probe", [{ x: 0, y: 0 }]))[0]
      const offset = (y * 256 + x) * 4
      return Array.from(tile.subarray(offset, offset + 4), decodeFloat16)
    },
  }
}
