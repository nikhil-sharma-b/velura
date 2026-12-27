import { expect, test, type Page } from "@playwright/test"

/** The bar and the marks of a box that moves, scales and turns (7c, 7d, 23b). */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const bar = (page: Page) => page.getByRole("toolbar", { name: "Transform" })
const box = (page: Page) => page.getByTestId("layer-transform")
const reading = (page: Page, name: "Width" | "Height" | "Angle") =>
  bar(page).getByRole("textbox", { name })
const button = (page: Page, name: string) =>
  bar(page).getByRole("button", { name, exact: true })
const handle = (page: Page, name: string) =>
  page.getByTestId(`transform-handle-${name}`)
const tip = (page: Page) => page.getByTestId("bar-tip")

/** A painted layer with its box up. */
async function openBox(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(500, 400)
  await page.mouse.down()
  await page.mouse.move(800, 550, { steps: 8 })
  await page.mouse.up()
  await expect(
    page.getByRole("button", { name: "Undo", includeHidden: true })
  ).toBeEnabled()
  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("Move, scale")
  await page.keyboard.press("Enter")
  await expect(box(page)).toBeVisible()
  await expect(bar(page)).toBeVisible()
}

async function middle(page: Page, name: string) {
  const { x, y, width, height } = (await handle(page, name).boundingBox())!
  return { x: x + width / 2, y: y + height / 2 }
}

const placement = (page: Page) =>
  box(page).locator("polygon").getAttribute("points")

test("the box's bar takes the selection tools' place", async ({ page }) => {
  await openBox(page)
  await expect(page.getByRole("toolbar")).toHaveCount(1)
  expect(await bar(page).boundingBox()).toEqual({
    x: 402,
    y: 28,
    width: 636,
    height: 46,
  })
  await expect(tip(page)).toContainText("Free proportions")
  await expect(reading(page, "Angle")).toHaveValue("0")
  await button(page, "Cancel").click()
  await expect(bar(page)).toHaveCount(0)
})

test("a size and an angle can be typed over", async ({ page }) => {
  await openBox(page)
  const height = await reading(page, "Height").inputValue()
  await reading(page, "Width").fill("240")
  await reading(page, "Width").press("Enter")
  // It sets the number, and is not yet the way out.
  await expect(box(page)).toBeVisible()
  await expect(reading(page, "Width")).toHaveValue("240")
  await expect(reading(page, "Height")).toHaveValue(height)
  await reading(page, "Angle").fill("-30")
  await reading(page, "Angle").press("Enter")
  await expect(reading(page, "Angle")).toHaveValue("-30")
  await expect(reading(page, "Width")).toHaveValue("240")
})

test("flips turn the box over where it stands", async ({ page }) => {
  await openBox(page)
  const before = await placement(page)
  await button(page, "Flip horizontally").click()
  await button(page, "Flip vertically").click()
  expect(await placement(page)).toBe(before)
  await button(page, "Apply").click()
  await expect(box(page)).toBeHidden()
  // The one step takes both back.
  await page.keyboard.press("ControlOrMeta+z")
  await expect(
    page.getByRole("button", { name: "Undo", includeHidden: true })
  ).toBeEnabled()
})

test("Tab goes from the box along the bar, and Enter and Esc end it", async ({
  page,
}) => {
  await openBox(page)
  await page.keyboard.press("Tab")
  await expect(button(page, "Flip horizontally")).toBeFocused()
  for (const name of ["Flip vertically", "Snapping", "Cancel", "Apply"]) {
    await page.keyboard.press("Tab")
    await expect(button(page, name)).toBeFocused()
  }
  await page.keyboard.press("Escape")
  await expect(box(page)).toBeHidden()

  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("Move, scale")
  await page.keyboard.press("Enter")
  await expect(box(page)).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(box(page)).toBeHidden()
})

test("the ends of a snapped edge are marked, with snapping on", async ({
  page,
}) => {
  await openBox(page)
  await expect(button(page, "Snapping")).toHaveAttribute("aria-pressed", "true")
  const marked = () =>
    page
      .locator("[data-testid^=transform-handle-][data-snapped]")
      .evaluateAll((handles) =>
        handles.map((each) => each.getAttribute("data-testid")).toSorted()
      )
  expect(await marked()).toEqual([])

  // The painting's left edge, from the clip that leaves the paper out.
  const d = await box(page).locator("clipPath path").getAttribute("d")
  const paper = Math.min(
    ...d!
      .split("ZM")[1]!
      .replace("Z", "")
      .split("L")
      .map((corner) => Number(corner.split(",")[0]))
  )
  const left = await middle(page, "left")
  // Clear of the middle's own mark, and of the handles.
  const y = left.y + 30
  await page.mouse.move(left.x + 40, y)
  await page.mouse.down()
  await page.mouse.move(paper + 43, y, { steps: 12 })
  await expect(page.getByTestId("snap-guide-x")).toHaveCount(1)
  expect(await marked()).toEqual([
    "transform-handle-bottom-left",
    "transform-handle-top-left",
  ])
  await page.mouse.up()
  await expect(page.getByTestId("snap-guide-x")).toHaveCount(0)

  await button(page, "Snapping").click()
  await expect(button(page, "Snapping")).toHaveAttribute(
    "aria-pressed",
    "false"
  )
  expect(await marked()).toEqual([])
})

test("turning shows the angle by the pointer, and Shift steps it by 15°", async ({
  page,
}) => {
  await openBox(page)
  const angle = page.getByTestId("transform-angle")
  await expect(angle).toHaveCount(0)
  const grip = await middle(page, "rotate")
  const pivot = (await page.getByTestId("transform-pivot").boundingBox())!
  const centre = {
    x: pivot.x + pivot.width / 2,
    y: pivot.y + pivot.height / 2,
  }
  const reach = centre.y - grip.y
  /** Where the grip is with the box turned so far. */
  const turnedTo = (degrees: number): [number, number] => {
    const at = (degrees * Math.PI) / 180
    return [centre.x + reach * Math.sin(at), centre.y - reach * Math.cos(at)]
  }
  await page.mouse.move(grip.x, grip.y)
  await page.mouse.down()
  await page.mouse.move(...turnedTo(20), { steps: 8 })
  await expect(tip(page)).toContainText("Step by 15°")
  await expect(angle).toHaveText("20°")
  await page.keyboard.down("Shift")
  await page.mouse.move(...turnedTo(21))
  await expect(angle).toHaveText("15°")
  await expect(reading(page, "Angle")).toHaveValue("15")
  const pill = (await angle.boundingBox())!
  const [x, top] = turnedTo(21)
  expect(pill.x - x).toBeCloseTo(19, 0)
  expect(top - pill.y).toBeCloseTo(46, 0)

  await page.mouse.up()
  await page.keyboard.up("Shift")
  await expect(angle).toHaveCount(0)
  await expect(tip(page)).toContainText("Free proportions")
})
