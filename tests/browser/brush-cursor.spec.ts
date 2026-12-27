import type { Locator, Page } from "@playwright/test"

import { brushDot, expect, openBrushCard, test } from "./studio-test"

/**
 * The brush cursor (app redesign code 21): two rings at the size the tool in
 * the hand really marks, in place of the pointer.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const MIDDLE = { x: 720, y: 450 }

const canvas = (page: Page) => page.getByRole("img", { name: "Drawing canvas" })
const ring = (page: Page) => page.getByTestId("size-cursor")
const middle = (page: Page) => ring(page).locator("span")

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(MIDDLE.x, MIDDLE.y)
}

/** Sets the size on the card, and brings the pointer back to the canvas. */
async function setSize(page: Page, size: number) {
  const card = await openBrushCard(page)
  const field = card.getByRole("textbox", { name: "Size" })
  await field.fill(String(size))
  await field.press("Enter")
  await page.keyboard.press("Escape")
  await expect(card).toBeHidden()
  await page.mouse.move(MIDDLE.x, MIDDLE.y)
}

const zoomOf = async (page: Page) =>
  Number(await page.getByRole("textbox", { name: "Zoom level" }).inputValue()) /
  100

async function expectDiameter(locator: Locator, css: number) {
  await expect
    .poll(async () => Math.abs((await locator.boundingBox())!.width - css))
    .toBeLessThan(1)
}

test("the ring is the brush's true size, round and centred on the pointer", async ({
  page,
}) => {
  await openStudio(page)
  await setSize(page, 64)
  await expect(ring(page)).toBeVisible()
  await expectDiameter(ring(page), 64 * (await zoomOf(page)))
  const box = (await ring(page).boundingBox())!
  expect(box.height).toBeCloseTo(box.width, 1)
  expect(box.x + box.width / 2).toBeCloseTo(MIDDLE.x, 0)
  expect(box.y + box.height / 2).toBeCloseTo(MIDDLE.y, 0)

  // Ink inside, white outside, whatever the art or the theme.
  await expect(ring(page)).toHaveCSS("border", "1px solid rgb(30, 28, 25)")
  await expect(ring(page)).toHaveCSS("outline-width", "1px")
  expect(
    await ring(page).evaluate((element) => getComputedStyle(element).outline)
  ).toMatch(/0\.7/)
  // It is the pointer, not something beside it.
  await expect(canvas(page)).toHaveCSS("cursor", "none")
})

test("the ring follows the size and the zoom as they change", async ({
  page,
}) => {
  await openStudio(page)
  await setSize(page, 100)
  const zoom = await zoomOf(page)
  await expectDiameter(ring(page), 100 * zoom)
  await page.keyboard.press("]")
  await expect(brushDot(page)).toHaveAccessibleName(/size 115 px/)
  await expectDiameter(ring(page), 115 * zoom)
  await page.keyboard.press("=")
  await expectDiameter(ring(page), 115 * zoom * 1.25)
})

test("a tiny brush keeps a ring that can be seen, and a large one gets a dot", async ({
  page,
}) => {
  await openStudio(page)
  await setSize(page, 1)
  await expectDiameter(ring(page), 6)
  await expect(middle(page)).toBeHidden()

  const zoom = await zoomOf(page)
  await setSize(page, Math.floor(58 / zoom))
  await expect(middle(page)).toBeHidden()
  await setSize(page, Math.ceil(64 / zoom))
  await expect(middle(page)).toBeVisible()
  const dot = (await middle(page).boundingBox())!
  expect(dot.width).toBe(4)
  expect(dot.x + 2).toBeCloseTo(MIDDLE.x, 0)
  expect(dot.y + 2).toBeCloseTo(MIDDLE.y, 0)
})

test("the ring is back under a pointer that rested while a dialog was open", async ({
  page,
}) => {
  await openStudio(page)
  await expect(ring(page)).toBeVisible()
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await expect(search).toBeFocused()
  await expect(ring(page)).toBeHidden()
  await page.keyboard.press("Escape")
  await expect(search).toBeHidden()
  await expect(ring(page)).toBeVisible()
})

test("every tool with a tip has the ring, and no other", async ({ page }) => {
  await openStudio(page)
  for (const key of ["e", "s", "b"]) {
    await page.keyboard.press(key)
    await expect(ring(page)).toBeVisible()
  }
  await page.keyboard.press("m")
  await expect(ring(page)).toBeHidden()
  await expect(canvas(page)).toHaveCSS("cursor", /^url\(.*, crosshair$/)
  await page.keyboard.press("b")
  await expect(ring(page)).toBeVisible()

  // Picking up a colour marks nothing, so it has the dropper alone.
  await page.keyboard.down("Alt")
  await expect(ring(page)).toBeHidden()
  await page.keyboard.up("Alt")
  await expect(ring(page)).toBeVisible()

  // Over a control the pointer is its own again.
  await page.getByRole("button", { name: "Undo" }).hover()
  await expect(ring(page)).toBeHidden()
})
