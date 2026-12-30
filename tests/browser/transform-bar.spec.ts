import { expect, test, type Page } from "@playwright/test"

/**
 * The bar and the marks of a box that moves, scales and turns (7c, 7d, 23b,
 * 40e, 40f).
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const bar = (page: Page) => page.getByRole("toolbar", { name: "Transform" })
const box = (page: Page) => page.getByTestId("layer-transform")
const reading = (page: Page, name: "X" | "Y" | "Width" | "Height" | "Angle") =>
  bar(page).getByRole("textbox", { name, exact: true })
const button = (page: Page, name: string) =>
  bar(page).getByRole("button", { name, exact: true })
const handle = (page: Page, name: string) =>
  page.getByTestId(`transform-handle-${name}`)
const pill = (page: Page) => page.getByTestId("key-hint-pill")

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
  // Nothing is held, so there is no key to name.
  await expect(pill(page)).toHaveCount(0)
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
  for (const name of ["X", "Y", "Width", "Height", "Angle"] as const) {
    await page.keyboard.press("Tab")
    await expect(reading(page, name)).toBeFocused()
  }
  for (const name of [
    "Rotate 90°",
    "Flip horizontally",
    "Flip vertically",
    "Snapping",
    "Cancel",
    "Apply",
  ]) {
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
  await expect(pill(page)).toContainText("Step by 15°")
  await page.mouse.move(...turnedTo(20), { steps: 8 })
  await expect(angle).toHaveText("20°")
  await page.keyboard.down("Shift")
  await page.mouse.move(...turnedTo(21))
  await expect(angle).toHaveText("15°")
  await expect(reading(page, "Angle")).toHaveValue("15")
  const badge = (await angle.boundingBox())!
  const [x, top] = turnedTo(21)
  expect(badge.x - x).toBeCloseTo(19, 0)
  expect(top - badge.y).toBeCloseTo(46, 0)

  await page.mouse.up()
  await page.keyboard.up("Shift")
  await expect(angle).toHaveCount(0)
  await expect(pill(page)).toHaveCount(0)
})

/** The box's own corner on the screen, by its top left handle. */
const cornerOnScreen = (page: Page) => middle(page, "top-left")

test("the pill under the bar names Shift while a corner is held", async ({
  page,
}) => {
  await openBox(page)
  const corner = await cornerOnScreen(page)
  await page.mouse.move(corner.x, corner.y)
  await page.mouse.down()
  await expect(pill(page)).toContainText("Free proportions")
  // Centred under the bar, and clear of it by 8.
  const under = (await pill(page).boundingBox())!
  expect(under.y).toBe(28 + 46 + 8)
  expect(under.height).toBe(30)
  expect(under.x + under.width / 2).toBeCloseTo(720, 0)
  await page.mouse.up()
  await expect(pill(page)).toHaveCount(0)

  // An edge goes one way whatever is held, and a move takes no key.
  const left = await middle(page, "left")
  await page.mouse.move(left.x, left.y)
  await page.mouse.down()
  await expect(pill(page)).toHaveCount(0)
  await page.mouse.up()
  await page.mouse.move(left.x + 60, left.y + 30)
  await page.mouse.down()
  await expect(pill(page)).toHaveCount(0)
  await page.mouse.up()
})

test("a place is typed, set by Enter or a press away, dropped by Esc", async ({
  page,
}) => {
  await openBox(page)
  const width = await reading(page, "Width").inputValue()
  const before = await cornerOnScreen(page)

  await reading(page, "X").click()
  await page.keyboard.type("120")
  await page.keyboard.press("Enter")
  await expect(reading(page, "X")).toHaveValue("120")
  await expect(reading(page, "Width")).toHaveValue(width)
  expect((await cornerOnScreen(page)).x).toBeLessThan(before.x)
  // The keyboard is the box's again: an arrow nudges it.
  await page.keyboard.press("ArrowRight")
  await expect(reading(page, "X")).toHaveValue("121")

  const y = await reading(page, "Y").inputValue()
  await reading(page, "Y").click()
  await page.keyboard.type("9")
  await page.keyboard.press("Escape")
  await expect(reading(page, "Y")).toHaveValue(y)
  await expect(box(page)).toBeVisible()

  // A press on the box itself sets it too.
  await reading(page, "Y").click()
  await page.keyboard.type("80")
  const corner = await cornerOnScreen(page)
  await page.mouse.click(corner.x + 40, corner.y + 90)
  await expect(reading(page, "Y")).toHaveValue("80")
  await expect(reading(page, "X")).toHaveValue("121")
})

test("tabbed to, a number's field ends on Enter and Esc unless typed in", async ({
  page,
}) => {
  await openBox(page)
  await page.keyboard.press("Tab")
  await page.keyboard.type("200")
  await page.keyboard.press("Enter")
  // Set, and still in hand for another go.
  await expect(reading(page, "X")).toBeFocused()
  await expect(reading(page, "X")).toHaveValue("200")
  await page.keyboard.type("300")
  await page.keyboard.press("Escape")
  await expect(reading(page, "X")).toHaveValue("200")
  await expect(box(page)).toBeVisible()
  // Nothing typed, so Enter is the way out, keeping the place.
  await page.keyboard.press("Enter")
  await expect(box(page)).toBeHidden()

  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("Move, scale")
  await page.keyboard.press("Enter")
  await expect(reading(page, "X")).toHaveValue("200")
  await page.keyboard.press("Tab")
  await page.keyboard.press("ArrowUp")
  await expect(reading(page, "X")).toHaveValue("201")
  await page.keyboard.press("Escape")
  await expect(box(page)).toBeHidden()
})

test("Rotate 90° turns the box a quarter clockwise about its pivot", async ({
  page,
}) => {
  await openBox(page)
  const size = async () => ({
    x: Number(await reading(page, "X").inputValue()),
    y: Number(await reading(page, "Y").inputValue()),
    width: Number(await reading(page, "Width").inputValue()),
    height: Number(await reading(page, "Height").inputValue()),
  })
  const was = await size()
  const pivot = await page.getByTestId("transform-pivot").boundingBox()

  await button(page, "Rotate 90°").click()
  await expect(reading(page, "Angle")).toHaveValue("90")
  expect(await page.getByTestId("transform-pivot").boundingBox()).toEqual(pivot)
  const turned = await size()
  // Its own width and height still, and the corner seen at the top left.
  expect(turned.width).toBe(was.width)
  expect(turned.height).toBe(was.height)
  expect(
    Math.abs(turned.x - (was.x + (was.width - was.height) / 2))
  ).toBeLessThanOrEqual(1)
  expect(
    Math.abs(turned.y - (was.y - (was.width - was.height) / 2))
  ).toBeLessThanOrEqual(1)

  for (const angle of ["180", "-90", "0"]) {
    await button(page, "Rotate 90°").click()
    await expect(reading(page, "Angle")).toHaveValue(angle)
  }
  expect(await size()).toEqual(was)
})
