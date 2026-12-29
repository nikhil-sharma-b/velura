import type { Page } from "@playwright/test"
import { PNG } from "pngjs"

import {
  expect,
  test,
  brushDot,
  brushSet,
  hideLayers,
  openBrushLibrary,
  showLayers,
} from "./studio-test"

/**
 * A size key pressed with the pen down (app redesign 59): the stroke stays on
 * the canvas, with its undo step, and the new size is the one in hand.
 */

/** How far from the middle a stroke starts and ends, and is measured. */
const REACH = 150
const MEASURE = 100

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const canvas = page.locator('canvas[aria-label="Drawing canvas"]')
  const bounds = (await canvas.boundingBox())!
  // Clear of the panels at the canvas's edges.
  const centre = {
    x: Math.round(bounds.width * 0.55),
    y: Math.round(bounds.height * 0.45),
  }
  /** To a place measured from the middle of the clear canvas. */
  const move = (x: number, y: number, steps = 1) =>
    page.mouse.move(bounds.x + centre.x + x, bounds.y + centre.y + y, { steps })
  const drag = async (
    from: readonly [number, number],
    to: readonly [number, number],
    midway?: () => Promise<void>
  ) => {
    await move(...from)
    await page.mouse.down()
    // A few samples each side of the key, and no more: each costs a frame,
    // which is slow where the GPU is software.
    await move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 5)
    await midway?.()
    await move(...to, 5)
    await page.mouse.up()
  }
  /** The canvas with the pointer parked away from everything compared. */
  const shot = async () => {
    await move(0, 220)
    await page.waitForTimeout(300)
    return PNG.sync.read(await canvas.screenshot())
  }
  /** How many pixels of a column differ between two shots, about `y`. */
  const painted = (a: PNG, b: PNG, x: number, y = 0) => {
    let count = 0
    for (let row = centre.y + y - 60; row < centre.y + y + 60; row++) {
      const i = (row * a.width + centre.x + x) * 4
      if ([0, 1, 2].some((c) => Math.abs(a.data[i + c] - b.data[i + c]) > 8))
        count++
    }
    return count
  }
  return { drag, shot, painted }
}

const undo = (page: Page) => page.getByRole("button", { name: "Undo" })

const sizeInHand = async (page: Page) =>
  Number(
    /size ([\d.]+) px/.exec(
      (await brushDot(page).getAttribute("aria-label"))!
    )![1]
  )

/** Several presses, so the change is large enough to measure. */
async function press(page: Page, key: "[" | "]", times = 4) {
  for (let i = 0; i < times; i++) await page.keyboard.press(key)
}

test("a brush stroke with ] pressed partway lands, at the new size from there on", async ({
  page,
}) => {
  const { drag, shot, painted } = await openStudio(page)
  const blank = await shot()
  const size = await sizeInHand(page)

  await drag([-REACH, 0], [REACH, 0], () => press(page, "]"))
  await expect(undo(page)).toBeEnabled()
  await expect.poll(() => sizeInHand(page)).toBeGreaterThan(size * 1.5)
  const resized = await shot()
  const before = painted(blank, resized, -MEASURE)
  const after = painted(blank, resized, MEASURE)
  expect(before).toBeGreaterThan(0)
  expect(after).toBeGreaterThan(before * 1.4)

  // The next stroke is the new size from end to end.
  await drag([-REACH, 120], [REACH, 120])
  const next = await shot()
  for (const x of [-MEASURE, MEASURE])
    expect(Math.abs(painted(blank, next, x, 120) - after)).toBeLessThanOrEqual(
      2
    )

  // One step each.
  await undo(page).click()
  await undo(page).click()
  await expect(undo(page)).toBeDisabled()
  const undone = await shot()
  expect(painted(blank, undone, MEASURE)).toBe(0)
})

test("a stroke with [ pressed partway lands too", async ({ page }) => {
  const { drag, shot, painted } = await openStudio(page)
  await press(page, "]", 6)
  const blank = await shot()

  await drag([-REACH, 0], [REACH, 0], () => press(page, "["))
  await expect(undo(page)).toBeEnabled()
  const resized = await shot()
  const after = painted(blank, resized, MEASURE)
  expect(after).toBeGreaterThan(0)
  expect(painted(blank, resized, -MEASURE)).toBeGreaterThan(after * 1.4)
})

test("an eraser stroke with ] pressed partway lands, with its undo step", async ({
  page,
}) => {
  const { drag, shot, painted } = await openStudio(page)
  const blank = await shot()
  await press(page, "]", 10)
  await drag([-REACH, 0], [REACH, 0])
  const drawn = await shot()

  await page.keyboard.press("e")
  const size = await sizeInHand(page)
  await drag([-REACH, 0], [REACH, 0], () => press(page, "]"))
  await expect.poll(() => sizeInHand(page)).toBeGreaterThan(size * 1.5)
  const erased = await shot()
  for (const x of [-MEASURE, MEASURE])
    expect(painted(blank, erased, x)).toBeLessThan(painted(blank, drawn, x))

  await undo(page).click()
  const undone = await shot()
  for (const x of [-MEASURE, MEASURE]) expect(painted(drawn, undone, x)).toBe(0)
})

/** A bar of paint down the middle, for a tool that moves what is there. */
async function paintBar(page: Page) {
  const studio = await openStudio(page)
  const blank = await studio.shot()
  await press(page, "]", 8)
  await studio.drag([0, -50], [0, 50])
  return { ...studio, blank, bar: await studio.shot() }
}

/** Drags across the bar, pressing ] before reaching it. */
async function dragAcross(
  page: Page,
  studio: Awaited<ReturnType<typeof paintBar>>
) {
  const { drag, shot, painted, blank, bar } = studio
  // Just past the bar, which only a stroke that lived beyond the key reaches.
  let past = 0
  while (painted(blank, bar, past)) past++
  past += 4
  await drag([-80, 0], [80, 0], () => press(page, "]", 2))
  const dragged = await shot()
  expect(painted(bar, dragged, past)).toBeGreaterThan(0)

  await undo(page).click()
  expect(painted(bar, await shot(), past)).toBe(0)
}

test("a smudge with ] pressed partway lands, with its undo step", async ({
  page,
}) => {
  const studio = await paintBar(page)
  await page.keyboard.press("s")
  const size = await sizeInHand(page)
  await dragAcross(page, studio)
  await expect.poll(() => sizeInHand(page)).toBeGreaterThan(size)
})

test("a wet brush stroke with ] pressed partway lands, with its undo step", async ({
  page,
}) => {
  const studio = await paintBar(page)
  await openBrushLibrary(page)
  await brushSet(page, "Built-in").click()
  await page
    .getByRole("button", { name: "Paint with Oil round", exact: true })
    .click()
  await dragAcross(page, studio)
})

test("an eraser mark on a vector layer lands with ] pressed partway", async ({
  page,
}) => {
  const { drag, shot, painted } = await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await hideLayers(page)
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
  const blank = await shot()
  await press(page, "]", 10)
  await drag([-REACH, 0], [REACH, 0])
  const drawn = await shot()
  expect(painted(blank, drawn, MEASURE)).toBeGreaterThan(0)

  await page.keyboard.press("e")
  await drag([-REACH, 0], [REACH, 0], () => press(page, "]"))
  const erased = await shot()
  expect(painted(blank, erased, MEASURE)).toBeLessThan(
    painted(blank, drawn, MEASURE)
  )

  await undo(page).click()
  expect(painted(drawn, await shot(), MEASURE)).toBe(0)
})
