import { expect, test, type Page } from "@playwright/test"

/**
 * The magic wand (10), through the engine's command seam and the pen, on a
 * fixture of flat colour regions:
 *
 *   x < 100, y < 100    red
 *   x < 100, y >= 100   red lifted 20 levels on green, for tolerance
 *   x >= 100            blue, holding a green square [130,170)×[40,80)
 *                       and a red island [180,195)×[10,30) cut off from
 *                       the red half
 */

declare global {
  interface Window {
    releaseReadback(failed?: Error): void
    sent: Promise<PromiseSettledResult<void>[]>
  }
}

const WIDTH = 200
const HEIGHT = 120

const RED = [200, 0, 0]
const NEAR_RED = [200, 20, 0]
const BLUE = [0, 0, 200]
const GREEN = [0, 160, 0]

function fixtureColour(x: number, y: number): number[] {
  if (x >= 180 && x < 195 && y >= 10 && y < 30) return RED
  if (x >= 130 && x < 170 && y >= 40 && y < 80) return GREEN
  if (x >= 100) return BLUE
  return y < 100 ? RED : NEAR_RED
}

async function openCanvas(page: Page): Promise<{ x: number; y: number }> {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  const pixels: number[] = []
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) pixels.push(...fixtureColour(x, y), 255)
  await page.evaluate(
    async ([width, height, pixels]) => {
      window.remountEngine()
      await window.engine.dispatch({
        type: "resize",
        width,
        height,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({
        type: "placeImage",
        image: { width, height, pixels: new Uint8Array(pixels) },
        origin: { x: 0, y: 0 },
      })
    },
    [WIDTH, HEIGHT, pixels] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  return { x: box.x, y: box.y }
}

type Mask = { width: number; height: number; data: number[] }

async function readMask(page: Page): Promise<Mask | null> {
  return page.evaluate(async () => {
    const mask = await window.engine.readSelection()
    return mask && { ...mask, data: Array.from(mask.data) }
  })
}

/** Every pixel the mask should hold wholly, and none other. */
function expectMask(
  mask: Mask | null,
  inside: (x: number, y: number) => boolean
) {
  expect(mask).not.toBeNull()
  const wrong: string[] = []
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const expected = inside(x, y) ? 255 : 0
      if (mask!.data[y * WIDTH + x] !== expected) wrong.push(`${x},${y}`)
    }
  expect(wrong.slice(0, 10)).toEqual([])
}

const wand = (
  page: Page,
  x: number,
  y: number,
  mode?: "add" | "subtract" | "intersect"
) =>
  page.evaluate(
    ([x, y, mode]) =>
      window.engine.dispatch({ type: "selectWand", x, y, mode }),
    [x, y, mode] as const
  )

const options = (
  page: Page,
  tolerance?: number,
  sample?: "layer" | "composite"
) =>
  page.evaluate(
    ([tolerance, sample]) =>
      window.engine.dispatch({ type: "setWandOptions", tolerance, sample }),
    [tolerance, sample] as const
  )

const steps = (page: Page) =>
  page.evaluate(() => window.engine.historyUsage().steps)

const inRed = (x: number, y: number) => x < 100 && y < 100
const inGreen = (x: number, y: number) =>
  x >= 130 && x < 170 && y >= 40 && y < 80
const inIsland = (x: number, y: number) =>
  x >= 180 && x < 195 && y >= 10 && y < 30
const inBlue = (x: number, y: number) =>
  x >= 100 && !inGreen(x, y) && !inIsland(x, y)

test("selects the flat region clicked, leaving a cut-off match out", async ({
  page,
}) => {
  await openCanvas(page)
  await options(page, 0)
  await wand(page, 50, 50)
  expectMask(await readMask(page), inRed)
})

test("tolerance widens the region to colours near the clicked one", async ({
  page,
}) => {
  await openCanvas(page)
  await options(page, 32)
  await wand(page, 50, 50)
  expectMask(await readMask(page), (x) => x < 100)
})

test("a region holding another keeps it as a hole", async ({ page }) => {
  await openCanvas(page)
  await options(page, 0)
  await wand(page, 110, 10)
  expectMask(await readMask(page), inBlue)
})

test("samples the active layer or the composite, as asked", async ({
  page,
}) => {
  await openCanvas(page)
  // A fresh empty layer above the picture is what the wand reads by default:
  // transparent everywhere, so all of it.
  await page.evaluate(() => window.engine.dispatch({ type: "addLayer" }))
  await options(page, 0, "layer")
  await wand(page, 50, 50)
  expectMask(await readMask(page), () => true)

  await options(page, 0, "composite")
  await wand(page, 50, 50)
  expectMask(await readMask(page), inRed)
  expect(await page.evaluate(() => window.engine.getSnapshot().wand)).toEqual({
    tolerance: 0,
    sample: "composite",
  })
})

test("combines with the selection there by add, subtract and intersect", async ({
  page,
}) => {
  await openCanvas(page)
  await options(page, 0)
  await wand(page, 110, 10)
  await wand(page, 150, 60, "add")
  expectMask(await readMask(page), (x, y) => inBlue(x, y) || inGreen(x, y))

  await page.evaluate(() =>
    window.engine.dispatch({
      type: "selectShape",
      shape: "rect",
      x: 0,
      y: 0,
      width: 200,
      height: 120,
    })
  )
  await wand(page, 110, 10, "subtract")
  expectMask(await readMask(page), (x, y) => !inBlue(x, y))

  await wand(page, 50, 50, "intersect")
  expectMask(await readMask(page), inRed)
})

/** Waits for a click's asynchronous readback to settle into a selection. */
async function afterClick(page: Page, before: unknown) {
  await page.waitForFunction(
    (before) =>
      JSON.stringify(window.engine.getSnapshot().selection) !== before,
    JSON.stringify(before)
  )
}

const selection = (page: Page) =>
  page.evaluate(() => window.engine.getSnapshot().selection)

test("a click with the wand in hand selects, shift adding, as one step each", async ({
  page,
}) => {
  const origin = await openCanvas(page)
  await options(page, 0)
  await page.evaluate(() =>
    window.engine.dispatch({ type: "setTool", tool: "magicWand" })
  )
  await page.mouse.click(origin.x + 50, origin.y + 50)
  await afterClick(page, null)
  expectMask(await readMask(page), inRed)
  const red = await selection(page)
  const before = await steps(page)

  await page.keyboard.down("Shift")
  await page.mouse.click(origin.x + 185, origin.y + 20)
  await page.keyboard.up("Shift")
  await afterClick(page, red)
  expectMask(await readMask(page), (x, y) => inRed(x, y) || inIsland(x, y))
  expect(await steps(page)).toBe(before + 1)

  await page.evaluate(() => window.engine.dispatch({ type: "undo" }))
  expectMask(await readMask(page), inRed)
})

/*
 * 63: what is sent or pressed while a click is still reading goes by what it
 * selects. Three black lines across a blank layer, so that selecting one of
 * them shows in what is done next.
 */
const LINE_A = { x: 100, y: 20 }
const LINE_B = { x: 100, y: 60 }
const LINE_C = { x: 100, y: 100 }
const LINES = [LINE_A, LINE_B, LINE_C]

type At = { x: number; y: number }

/** A pen drawn across the canvas along one row. */
async function drawAcross(page: Page, origin: At, y: number) {
  await page.mouse.move(origin.x + 20, origin.y + y)
  await page.mouse.down()
  await page.mouse.move(origin.x + 180, origin.y + y, { steps: 8 })
  await page.mouse.up()
}

async function openLines(page: Page, fluid = false): Promise<At> {
  await page.goto("http://127.0.0.1:3101/tests/harness/")
  await page.waitForFunction(() => !!window.engine)
  await page.evaluate(
    async ([width, height, fluid]) => {
      window.remountEngine({ manualFluidClock: true })
      await window.engine.dispatch({
        type: "resize",
        width: width as number,
        height: height as number,
        devicePixelRatio: 1,
      })
      await window.engine.dispatch({ type: "initialize" })
      await window.engine.dispatch({ type: "setStabilization", strength: 0 })
      await window.engine.dispatch({
        type: "setBrush",
        radius: 6,
        flow: 1,
        ...(fluid && {
          fluid: {
            water: 0.5,
            drying: 0.5,
            bleed: 0,
            edge: 0,
            granulation: 0,
          },
        }),
      })
      await window.engine.dispatch({ type: "setColor", hex: "#000000" })
    },
    [WIDTH, HEIGHT, fluid] as const
  )
  const box = (await page.locator("canvas").boundingBox())!
  for (const { y } of LINES) await drawAcross(page, box, y)
  // The last line lands a frame after the pen lifts.
  await expect.poll(() => steps(page)).toBe(LINES.length)
  await options(page, 128)
  return { x: box.x, y: box.y }
}

/** Whether each point shows the black ink, the red, or paper. */
const inkAt = (page: Page, points: At[]) =>
  page.evaluate(async (points) => {
    const { data, width } = await window.engine.readPixels()
    return points.map(({ x, y }) => {
      const [red, green] = data.slice((y * width + x) * 4)
      if (green! > 180) return "paper"
      return red! > 150 ? "red" : "black"
    })
  }, points)

/** Holds every readback, so that a click made now goes on reading. */
const holdReadback = (page: Page) =>
  page.evaluate(() => {
    const map = GPUBuffer.prototype.mapAsync
    const held = new Promise<Error | undefined>((resolve) => {
      window.releaseReadback = (failed) => {
        GPUBuffer.prototype.mapAsync = map
        resolve(failed)
      }
    })
    GPUBuffer.prototype.mapAsync = async function (
      ...args: Parameters<typeof map>
    ) {
      const failed = await held
      if (failed) throw failed
      return map.apply(this, args)
    }
  })

const releaseReadback = (page: Page) =>
  page.evaluate(() => window.releaseReadback())

const wandTool = (page: Page) =>
  page.evaluate(() =>
    window.engine.dispatch({ type: "setTool", tool: "magicWand" })
  )

/** Sends commands without waiting on them, in the order given. */
const send = (
  page: Page,
  ...commands: Parameters<Window["engine"]["dispatch"]>[0][]
) =>
  page.evaluate((commands) => {
    for (const command of commands) void window.engine.dispatch(command)
  }, commands)

const clearActive = async (page: Page) => ({
  type: "clearLayer" as const,
  id: await page.evaluate(() => window.engine.getSnapshot().activeLayerId),
})

const click = (at: At, mode?: "add") => ({
  type: "selectWand" as const,
  ...at,
  mode,
})

for (const sample of ["layer", "composite"] as const)
  test(`a layer cleared straight after a click loses only what it selects, sampling the ${sample}`, async ({
    page,
  }) => {
    await openLines(page)
    await options(page, undefined, sample)
    const clear = await clearActive(page)
    const before = await steps(page)

    await holdReadback(page)
    await send(page, click(LINE_A), clear)
    expect(await steps(page)).toBe(before)

    await releaseReadback(page)
    await expect.poll(() => steps(page)).toBe(before + 2)
    expect(await inkAt(page, LINES)).toEqual(["paper", "black", "black"])
  })

test("a clear follows a click made with the pen, and a shift-click behind it", async ({
  page,
}) => {
  const origin = await openLines(page)
  await wandTool(page)
  const clear = await clearActive(page)
  const before = await steps(page)

  await holdReadback(page)
  await page.mouse.click(origin.x + LINE_A.x, origin.y + LINE_A.y)
  await page.keyboard.down("Shift")
  await page.mouse.click(origin.x + LINE_B.x, origin.y + LINE_B.y)
  await page.keyboard.up("Shift")
  await send(page, clear)

  await releaseReadback(page)
  await expect.poll(() => steps(page)).toBe(before + 3)
  expect(await inkAt(page, LINES)).toEqual(["paper", "paper", "black"])
})

for (const lifted of [true, false])
  test(`a stroke begun straight after a click is clipped to what it selects${lifted ? "" : ", and goes on once it has"}`, async ({
    page,
  }) => {
    const origin = await openLines(page)
    await wandTool(page)
    const between = { x: 100, y: 40 }
    const before = await steps(page)

    await holdReadback(page)
    await page.mouse.click(origin.x + LINE_A.x, origin.y + LINE_A.y)
    await send(
      page,
      { type: "setTool", tool: "brush" },
      { type: "setColor", hex: "#ff0000" }
    )
    // Down the screen, across all three lines.
    await page.mouse.move(origin.x + 100, origin.y + 5)
    await page.mouse.down()
    await page.mouse.move(origin.x + 100, origin.y + 45, { steps: 8 })
    if (!lifted) await releaseReadback(page)
    await page.mouse.move(origin.x + 100, origin.y + 115, { steps: 8 })
    await page.mouse.up()
    if (lifted) await releaseReadback(page)

    await expect.poll(() => steps(page)).toBe(before + 2)
    expect(await inkAt(page, [...LINES, between])).toEqual([
      "red",
      "black",
      "black",
      "paper",
    ])
  })

test("a lasso drawn while a click reads keeps all of its outline", async ({
  page,
}) => {
  const origin = await openLines(page)
  await wandTool(page)
  const clear = await clearActive(page)
  const before = await steps(page)

  await holdReadback(page)
  await page.mouse.click(origin.x + LINE_A.x, origin.y + LINE_A.y)
  await send(page, { type: "setTool", tool: "lasso" })
  // Round the middle line, in more points than the pen's buffer holds.
  await page.keyboard.down("Shift")
  await page.mouse.move(origin.x + 10, origin.y + 50)
  await page.mouse.down()
  for (const [x, y] of [
    [190, 50],
    [190, 70],
    [10, 70],
    [10, 50],
  ])
    await page.mouse.move(origin.x + x!, origin.y + y!, { steps: 200 })
  await page.mouse.up()
  await page.keyboard.up("Shift")
  await send(page, clear)
  await releaseReadback(page)

  await expect.poll(() => steps(page)).toBe(before + 3)
  const onB = [{ x: 30, y: 57 }, LINE_B, { x: 170, y: 57 }]
  expect(await inkAt(page, [LINE_A, ...onB, LINE_C])).toEqual([
    "paper",
    "paper",
    "paper",
    "paper",
    "black",
  ])
})

test("a clear follows a click that had wet paint to dry first", async ({
  page,
}) => {
  await openLines(page, true)
  expect(await page.evaluate(() => window.engine.getSnapshot().wet)).toBe(true)
  const clear = await clearActive(page)

  await page.evaluate(
    async (commands) => {
      await Promise.all(commands.map((c) => window.engine.dispatch(c)))
    },
    [click(LINE_A), clear]
  )
  expect(await inkAt(page, LINES)).toEqual(["paper", "black", "black"])
})

test("a click that cannot be read takes what was sent after it along", async ({
  page,
}) => {
  await openLines(page)
  const clear = await clearActive(page)

  await holdReadback(page)
  await page.evaluate(
    (commands) => {
      window.sent = Promise.allSettled(
        commands.map((c) => window.engine.dispatch(c))
      )
    },
    [click(LINE_A), clear]
  )
  await page.evaluate(() => window.releaseReadback(new Error("No readback.")))

  expect(
    await page.evaluate(async () =>
      (await window.sent).map((result) => result.status)
    )
  ).toEqual(["rejected", "fulfilled"])
  // Run now, the clear would have taken the whole layer.
  expect(await inkAt(page, LINES)).toEqual(["black", "black", "black"])

  // And the next is made as ever.
  await send(page, click(LINE_A), clear)
  await expect
    .poll(() => inkAt(page, LINES))
    .toEqual(["paper", "black", "black"])
})
