import { expect, test, type Page } from "@playwright/test"

import { holdFrames } from "./held-frames"

/**
 * Undo and redo, through the engine's command seam and the pixels it presents.
 *
 * The claim under test is not that a stack pops in the right order — that is
 * settled in unit tests against a fake surface — but that the pixels a step
 * restores are the pixels that were there, after they have made the round trip
 * through GPU textures, the tile store's compression, and the browser's own
 * filesystem.
 */

const WIDTH = 200
const HEIGHT = 120

/** Inside the seeded scene's opaque wide-gamut green rectangle. */
const IN_GREEN = { x: 20, y: 10 }

type Image = { width: number; data: number[] }

/**
 * A history small enough that a handful of strokes crosses both boundaries.
 * The compressed pool is sized in compressed terms: a deflated tile is a
 * fraction of the raw half-megabyte one, so a warm budget measured in raw
 * tiles would never overflow and nothing would ever reach disk.
 */
const TINY_HISTORY = {
  budgetBytes: 64 * 1024 * 1024,
  hotBytes: 1024 * 1024,
  warmBytes: 4 * 1024,
}

async function openCanvas(
  page: Page,
  history?: typeof TINY_HISTORY
): Promise<{ x: number; y: number }> {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, budget]) => {
      window.remountEngine(
        budget ? { history: budget as Record<string, number> } : undefined
      )
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({ type: "setBrush", radius: 6 })
    },
    [WIDTH, HEIGHT, history] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  return { x: box.x, y: box.y }
}

async function painted(page: Page): Promise<Image> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  )
  return page.evaluate(async () => {
    const pixels = await window.engine.readPixels()
    return { width: pixels.width, data: Array.from(pixels.data) }
  })
}

/** One horizontal mark at a given height, so strokes can be told apart. */
async function paint(
  page: Page,
  origin: { x: number; y: number },
  y: number,
  from = 10,
  to = 30
) {
  const before = await page.evaluate(() => window.engine.historyUsage().steps)
  await page.mouse.move(origin.x + from, origin.y + y)
  await page.mouse.down()
  await page.mouse.move(origin.x + to, origin.y + y, { steps: 20 })
  await page.mouse.up()
  // The mark is composited on the next frame and read back after that, so the
  // step exists a little after the pen does.
  await page.waitForFunction(
    (steps) => window.engine.historyUsage().steps > steps,
    before
  )
}

const undo = (page: Page) =>
  page.evaluate(() => window.engine.dispatch({ type: "undo" }))
const redo = (page: Page) =>
  page.evaluate(() => window.engine.dispatch({ type: "redo" }))

const channel = (image: Image, at: { x: number; y: number }, index: number) =>
  image.data[(at.y * image.width + at.x) * 4 + index]

/** Painting is dark ink, so a marked pixel is dark in every channel. */
const isInk = (image: Image, at: { x: number; y: number }) =>
  channel(image, at, 0) < 128 &&
  channel(image, at, 1) < 128 &&
  channel(image, at, 2) < 128

test("undo takes back a stroke, pixel for pixel, and redo puts it back", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  const scene = await painted(page)
  expect(isInk(scene, IN_GREEN)).toBe(false)

  await paint(page, origin, IN_GREEN.y)
  const marked = await painted(page)
  expect(isInk(marked, IN_GREEN)).toBe(true)

  await undo(page)
  // Every pixel, not a sample of them: an undo that is close is not an undo.
  expect(await painted(page)).toEqual(scene)

  await redo(page)
  expect(await painted(page)).toEqual(marked)
})

test("one stroke is one step", async ({ page }) => {
  const origin = await openCanvas(page)
  const scene = await painted(page)
  await paint(page, origin, 20)
  const first = await painted(page)
  await paint(page, origin, 40)
  const second = await painted(page)
  expect(second).not.toEqual(first)

  await undo(page)
  expect(await painted(page)).toEqual(first)
  await undo(page)
  expect(await painted(page)).toEqual(scene)
  expect(await page.evaluate(() => window.engine.getSnapshot().canUndo)).toBe(
    false
  )
})

test("a zoom straight after the pen lifts keeps that stroke, and one begun meanwhile", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  const origin = await openCanvas(page)
  const scene = await painted(page)
  const zoom = (factor: number) =>
    page.evaluate(
      (factor) => window.engine.dispatch({ type: "zoomView", factor }),
      factor
    )
  const from = async (x: number, y: number) => {
    await page.mouse.move(origin.x + x, origin.y + y)
    await page.mouse.down()
  }
  const to = (x: number, y: number) =>
    page.mouse.move(origin.x + x, origin.y + y, { steps: 12 })

  // The zoom lands the stroke, ahead of the frame the lift asked for.
  await from(60, 40)
  await to(140, 40)
  let release = await holdFrames(page)
  await page.mouse.up()
  await zoom(0.8)
  await release()
  await zoom(1.25)

  // The same, with the next stroke begun before that frame has run. It is
  // drawn zoomed out about the middle, so it covers x 50 to 150 at y 85.
  await from(60, 30)
  await to(140, 30)
  release = await holdFrames(page)
  await page.mouse.up()
  await zoom(0.8)
  await from(60, 80)
  await to(140, 80)
  await release()
  await page.mouse.up()
  await zoom(1.25)

  const marked = await painted(page)
  for (const x of [60, 100, 139]) expect(isInk(marked, { x, y: 40 })).toBe(true)
  for (const x of [60, 100, 139]) expect(isInk(marked, { x, y: 30 })).toBe(true)
  for (const x of [50, 100, 149]) expect(isInk(marked, { x, y: 85 })).toBe(true)
  // One step each.
  for (let step = 0; step < 3; step++) await undo(page)
  expect(await painted(page)).toEqual(scene)
  expect(errors).toEqual([])
})

test("painting after an undo abandons what was undone", async ({ page }) => {
  const origin = await openCanvas(page)
  await paint(page, origin, 20)
  const first = await painted(page)
  await paint(page, origin, 40)
  await undo(page)
  expect(await painted(page)).toEqual(first)

  await paint(page, origin, 60)
  const snapshot = await page.evaluate(() => window.engine.getSnapshot())
  expect(snapshot.canRedo).toBe(false)
  await undo(page)
  expect(await painted(page)).toEqual(first)
})

test("undo covers layer operations, and the pixels of a removed layer", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  const scene = await painted(page)

  const added = await page.evaluate(async () => {
    await window.engine.dispatch({ type: "addLayer" })
    return window.engine.getSnapshot().activeLayerId
  })
  await paint(page, origin, IN_GREEN.y)
  const marked = await painted(page)
  expect(isInk(marked, IN_GREEN)).toBe(true)

  // Halving the layer's opacity is a step of its own.
  await page.evaluate(
    (id) => window.engine.dispatch({ type: "setLayer", id, opacity: 0.5 }),
    added
  )
  const faded = await painted(page)
  expect(faded).not.toEqual(marked)

  // Removing the layer takes its pixels with it.
  await page.evaluate(
    (id) => window.engine.dispatch({ type: "removeLayer", id }),
    added
  )
  expect(await painted(page)).toEqual(scene)

  await undo(page)
  const back = await page.evaluate(() => window.engine.getSnapshot())
  expect(back.layers).toHaveLength(2)
  expect(await painted(page)).toEqual(faded)

  await undo(page)
  expect(await painted(page)).toEqual(marked)
  await undo(page)
  expect(await painted(page)).toEqual(scene)
  await undo(page)
  // The layer that was added is gone again, and so is the scene's history.
  expect(
    await page.evaluate(() => window.engine.getSnapshot().layers.length)
  ).toBe(1)
})

test("a duplicated layer's pixels survive undoing and redoing it", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  await paint(page, origin, IN_GREEN.y)
  const marked = await painted(page)
  const copied = await page.evaluate(async () => {
    const id = window.engine.getSnapshot().activeLayerId
    await window.engine.dispatch({ type: "duplicateLayer", id })
    return window.engine.getSnapshot().layers.length
  })
  expect(copied).toBe(2)
  const doubled = await painted(page)

  await undo(page)
  expect(await painted(page)).toEqual(marked)
  await redo(page)
  expect(await painted(page)).toEqual(doubled)
})

test("a duplicated group's pixels and masks survive undoing and redoing it", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  await paint(page, origin, IN_GREEN.y)
  // Half hidden by a mask, so a copy that lost one would show.
  const group = await page.evaluate(async () => {
    const id = window.engine.getSnapshot().activeLayerId
    await window.engine.dispatch({ type: "addGroup", ids: [id] })
    const [group] = window.engine.getSnapshot().layers
    await window.engine.dispatch({ type: "addMask", id: group.id })
    await window.engine.dispatch({ type: "selectMask", id: group.id })
    return group.id
  })
  await paint(page, origin, IN_GREEN.y)
  const single = await painted(page)

  await page.evaluate(
    (id) => window.engine.dispatch({ type: "duplicateLayer", id }),
    group
  )
  // The copy alone looks as the group alone did.
  const show = (visible: boolean) =>
    page.evaluate(
      ({ id, visible }) =>
        window.engine.dispatch({ type: "setLayer", id, visible }),
      { id: group, visible }
    )
  await show(false)
  expect(await painted(page)).toEqual(single)
  await undo(page)
  await undo(page)
  expect(
    await page.evaluate(() => window.engine.getSnapshot().layers.length)
  ).toBe(1)
  expect(await painted(page)).toEqual(single)
  await redo(page)
  await show(false)
  expect(await painted(page)).toEqual(single)
})

test("a group's mask takes the paint, over a locked layer too, and undo gives it back", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  await paint(page, origin, IN_GREEN.y)
  const marked = await painted(page)
  await page.evaluate(async () => {
    const { activeLayerId: id } = window.engine.getSnapshot()
    await window.engine.dispatch({ type: "setLayer", id, locked: true })
    // Two deep, so the mask is not the nearest group's to the layer.
    await window.engine.dispatch({ type: "addGroup", ids: [id] })
    const [inner] = window.engine.getSnapshot().layers
    await window.engine.dispatch({ type: "addGroup", ids: [inner.id] })
    const [outer] = window.engine.getSnapshot().layers
    await window.engine.dispatch({ type: "addMask", id: outer.id })
    await window.engine.dispatch({ type: "selectMask", id: outer.id })
  })
  expect(await painted(page)).toEqual(marked)
  expect(
    await page.evaluate(() => {
      const state = window.engine.getSnapshot()
      return [state.paintingMask, state.maskedGroupId === state.layers[0].id]
    })
  ).toEqual([true, true])

  await paint(page, origin, IN_GREEN.y)
  const masked = await painted(page)
  expect(masked).not.toEqual(marked)

  await undo(page)
  expect(await painted(page)).toEqual(marked)
  await redo(page)
  expect(await painted(page)).toEqual(masked)
})

test("undo takes back paint on a mask, not on the layer under it", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  await paint(page, origin, IN_GREEN.y)
  const marked = await painted(page)

  // Painting a mask hides the layer where the mark falls.
  await page.evaluate(async () => {
    const id = window.engine.getSnapshot().activeLayerId
    await window.engine.dispatch({ type: "addMask", id })
    await window.engine.dispatch({ type: "selectMask", id })
  })
  await paint(page, origin, IN_GREEN.y)
  const masked = await painted(page)
  expect(masked).not.toEqual(marked)

  await undo(page)
  expect(await painted(page)).toEqual(marked)
  await redo(page)
  expect(await painted(page)).toEqual(masked)
})

test("a long session crosses the tiers without exhausting memory, and still restores exactly", async ({
  page,
}) => {
  test.slow()
  const origin = await openCanvas(page, TINY_HISTORY)
  const scene = await painted(page)
  const marks: Image[] = []
  for (let step = 0; step < 12; step++) {
    await paint(page, origin, 8 + step * 8, 6, 60)
    marks.push(await painted(page))
  }

  const usage = await page.evaluate(() => window.engine.historyUsage())
  // History is holding far more than it is keeping in memory: the older tiles
  // are compressed, and the oldest have left memory for OPFS altogether.
  expect(usage.heldBytes).toBeGreaterThan(usage.residentBytes)
  expect(usage.residentBytes).toBeLessThanOrEqual(
    TINY_HISTORY.hotBytes + TINY_HISTORY.warmBytes
  )
  expect(usage.spilledBytes).toBeGreaterThan(0)

  // All the way back down through every tier, each step exact. The deepest
  // steps are the spilled ones, and they are the ones timed below.
  const timings: number[] = []
  for (let step = marks.length - 1; step > 0; step--) {
    expect(await painted(page)).toEqual(marks[step])
    timings.push(
      await page.evaluate(async () => {
        const started = performance.now()
        await window.engine.dispatch({ type: "undo" })
        return performance.now() - started
      })
    )
  }
  await undo(page)
  expect(await painted(page)).toEqual(scene)

  // Responsive at the deepest tier: reading a step back off disk and
  // inflating it stays well inside the time a keystroke may take, even on the
  // software rasterizer this suite runs on.
  expect(Math.max(...timings)).toBeLessThan(250)

  // And all the way forward again.
  for (const mark of marks) {
    await redo(page)
    expect(await painted(page)).toEqual(mark)
  }
})

test("a stroke's tiles are hashed and compressed on a worker, which goes with the engine", async ({
  page,
}) => {
  // Where the worker cannot load the same work is done on the main thread
  // and every other test here passes all the same, so that it started is
  // held on its own (live brushes 28).
  await openCanvas(page, TINY_HISTORY)
  const tileWorkers = () =>
    page.workers().filter((worker) => worker.url().includes("tile-worker"))
  await expect.poll(() => tileWorkers().length).toBe(1)

  await page.evaluate(() => window.engine.dispose())
  await expect.poll(() => tileWorkers().length).toBe(0)
})

/** Four tiles by two, so a stroke corner to corner has a box of all eight. */
const WIDE = { width: 1024, height: 512 }
const TILE_BYTES = 256 * 256 * 8

async function openWideCanvas(page: Page, wet: boolean) {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([size, wet]) => {
      window.remountEngine()
      await window.engine.dispatch({
        type: "resize",
        ...(size as typeof WIDE),
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({
        type: "setBrush",
        radius: 6,
        scatter: { amount: 8, count: 1, axes: "both" },
        ...(wet ? { wet: { pickup: 0.5 }, flow: 0.5 } : {}),
      })
    },
    [WIDE, wet] as const
  )
}

/**
 * Throws one scattered stroke corner to corner, answering how many tiles
 * history read back for it: the size of the one buffer mapped for reading
 * while the step was recorded, in tiles.
 */
async function scatteredStroke(page: Page): Promise<number> {
  await page.evaluate(() => {
    const { createBuffer } = GPUDevice.prototype
    const mapped: number[] = []
    GPUDevice.prototype.createBuffer = function (descriptor) {
      if (descriptor.usage & GPUBufferUsage.MAP_READ)
        mapped.push(descriptor.size)
      return createBuffer.call(this, descriptor)
    }
    Object.assign(window, {
      readbacks: () => {
        GPUDevice.prototype.createBuffer = createBuffer
        return mapped
      },
    })
  })
  const box = (await page.locator("canvas").boundingBox())!
  await page.mouse.move(box.x + 40, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(box.x + 980, box.y + 480, { steps: 60 })
  await page.mouse.up()
  await page.waitForFunction(() => window.engine.historyUsage().steps > 0)
  const mapped = await page.evaluate(() =>
    (window as unknown as { readbacks: () => number[] }).readbacks()
  )
  expect(mapped).toHaveLength(1)
  return mapped[0] / TILE_BYTES
}

for (const wet of [false, true])
  test(`a scattered ${wet ? "wet" : "dry"} stroke reads back the tiles its dabs drew into, and is still undone exactly`, async ({
    page,
  }) => {
    // On CI's software GPU this has run to within a quarter of the minute an
    // ordinary test is given there, or past it.
    test.slow()
    await openWideCanvas(page, wet)
    const scene = await painted(page)
    const tiles = await scatteredStroke(page)
    // The stroke's box is all eight tiles; its dabs, thrown no further than
    // 48 px from the diagonal, miss the two corners it does not pass through.
    expect(tiles).toBeGreaterThan(1)
    expect(tiles).toBeLessThanOrEqual(6)

    // A tile drawn into and not read back would be left as the stroke made
    // it by the undo, so every pixel is the check that none was missed.
    const marked = await painted(page)
    expect(marked).not.toEqual(scene)
    await undo(page)
    expect(await painted(page)).toEqual(scene)
    await redo(page)
    expect(await painted(page)).toEqual(marked)
  })
