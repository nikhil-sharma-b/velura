import { intersectRect, type PixelRect } from "../doc/tile-grid"
import { featherBandShader } from "../shaders/feather-band"

/**
 * Coverage softened to 16 bits rather than the selection's 8: the band fades
 * out where the feather has all but ended, a fraction of one part in 255.
 */
const SOFTENED_FORMAT = "r16float"
/** The Gaussian's deviation is held to about this many texels. */
const DEVIATION = 4

/** The softening of a feather `radius` document pixels either side of an edge. */
export function featherSoftening(radius: number) {
  // The feather's own deviation: see `featherSelection`.
  const deviation = radius / 2
  // A wide blur is smooth enough to be drawn small, which is what keeps the
  // widest as quick as the narrowest.
  const shrink = Math.max(1, Math.ceil(deviation / DEVIATION))
  const sigma = deviation / shrink
  return { shrink, sigma, reach: Math.ceil(4 * sigma) }
}

/** The selection as the renderer holds it; `version` moves on as it changes. */
export type BandSelection = {
  view: GPUTextureView
  bounds: PixelRect
  version: number
}

export type FeatherBand = {
  /** Softens the selection by `radius`, unless that is what is held. */
  prepare(
    selection: BandSelection,
    radius: number,
    document: { width: number; height: number }
  ): void
  /** Draws the band over a pass on the presented frame. */
  draw(pass: GPURenderPassEncoder): void
  /** Lets go of what was softened, once no band is shown. */
  release(): void
  destroy(): void
}

/**
 * The soft band that shows where a feather would fade the selection's edge
 * (app redesign 09). Only ever on the screen, and only softened again when the
 * selection or the radius changes.
 */
export function createFeatherBand(
  device: GPUDevice,
  format: GPUTextureFormat,
  presentUniform: GPUBuffer
): FeatherBand {
  const shader = device.createShaderModule({ code: featherBandShader })
  const pipeline = (entryPoint: string, target: GPUColorTargetState) =>
    device.createRenderPipeline({
      label: `feather-band:${entryPoint}`,
      layout: "auto",
      vertex: { module: shader, entryPoint: "vertexMain" },
      fragment: { module: shader, entryPoint, targets: [target] },
      primitive: { topology: "triangle-list" },
    })
  const over: GPUBlendComponent = {
    srcFactor: "one",
    dstFactor: "one-minus-src-alpha",
  }
  const pipelines = {
    shrink: pipeline("shrinkMain", { format: SOFTENED_FORMAT }),
    across: pipeline("acrossMain", { format: SOFTENED_FORMAT }),
    down: pipeline("downMain", { format: SOFTENED_FORMAT }),
    band: pipeline("bandMain", {
      format,
      blend: { color: over, alpha: over },
    }),
  }
  const uniform = device.createBuffer({
    label: "feather-band",
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const sampler = device.createSampler({
    magFilter: "linear",
    minFilter: "linear",
  })
  let softened:
    | {
        width: number
        height: number
        /** Blurred between, and what is drawn from last. */
        textures: [GPUTexture, GPUTexture]
        radius: number
        version: number
        bindGroup: GPUBindGroup
      }
    | undefined

  function release() {
    softened?.textures.forEach((texture) => texture.destroy())
    softened = undefined
  }

  return {
    prepare(selection, radius, document) {
      if (softened?.radius === radius && softened.version === selection.version)
        return
      const { shrink, sigma, reach } = featherSoftening(radius)
      const width = Math.ceil(document.width / shrink)
      const height = Math.ceil(document.height / shrink)
      if (softened?.width !== width || softened.height !== height) {
        release()
        const texture = () =>
          device.createTexture({
            label: "feather-band",
            size: { width, height },
            format: SOFTENED_FORMAT,
            usage:
              GPUTextureUsage.TEXTURE_BINDING |
              GPUTextureUsage.RENDER_ATTACHMENT,
          })
        const textures: [GPUTexture, GPUTexture] = [texture(), texture()]
        softened = {
          width,
          height,
          textures,
          radius,
          version: selection.version,
          bindGroup: device.createBindGroup({
            layout: pipelines.band.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: textures[0].createView() },
              { binding: 1, resource: { buffer: uniform } },
              { binding: 2, resource: { buffer: presentUniform } },
              { binding: 3, resource: sampler },
            ],
          }),
        }
      }
      softened.radius = radius
      softened.version = selection.version

      const values = new ArrayBuffer(16)
      new Int32Array(values).set([shrink, reach])
      new Float32Array(values)[2] = sigma
      device.queue.writeBuffer(uniform, 0, values)

      // Nothing further from the selection than the blur reaches is covered.
      const left = Math.floor(selection.bounds.x / shrink) - reach
      const top = Math.floor(selection.bounds.y / shrink) - reach
      const right =
        Math.ceil((selection.bounds.x + selection.bounds.width) / shrink) +
        reach
      const bottom =
        Math.ceil((selection.bounds.y + selection.bounds.height) / shrink) +
        reach
      const region = intersectRect(
        { x: left, y: top, width: right - left, height: bottom - top },
        { x: 0, y: 0, width, height }
      )!
      const [first, second] = softened.textures.map((each) => each.createView())
      const encoder = device.createCommandEncoder()
      const run = (
        using: GPURenderPipeline,
        source: GPUTextureView,
        view: GPUTextureView
      ) => {
        const pass = encoder.beginRenderPass({
          colorAttachments: [{ view, loadOp: "clear", storeOp: "store" }],
        })
        pass.setPipeline(using)
        pass.setBindGroup(
          0,
          device.createBindGroup({
            layout: using.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: source },
              { binding: 1, resource: { buffer: uniform } },
            ],
          })
        )
        pass.setScissorRect(region.x, region.y, region.width, region.height)
        pass.draw(3)
        pass.end()
      }
      run(pipelines.shrink, selection.view, first)
      run(pipelines.across, first, second)
      run(pipelines.down, second, first)
      device.queue.submit([encoder.finish()])
    },
    draw(pass) {
      if (!softened) return
      pass.setPipeline(pipelines.band)
      pass.setBindGroup(0, softened.bindGroup)
      pass.draw(3)
    },
    release,
    destroy() {
      release()
      uniform.destroy()
    },
  }
}
