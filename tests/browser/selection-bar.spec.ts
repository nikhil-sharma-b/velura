import { expect, test, type Page } from "@playwright/test"

/**
 * The bar at the top of the painting while a selection tool is in the hand
 * (7a, 7b, 9g, 23a, 23g).
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const TOOLS = [
  ["m", "Rectangle selection"],
  ["Shift+m", "Ellipse selection"],
  ["l", "Lasso"],
  ["Shift+l", "Polygonal lasso"],
  ["w", "Magic wand"],
] as const
const MODES = [
  "Replace selection",
  "Add to selection",
  "Subtract from selection",
  "Intersect with selection",
] as const

const bar = (page: Page) => page.getByRole("toolbar", { name: "Selection" })
const radio = (page: Page, name: string) =>
  bar(page).getByRole("radio", { name, exact: true })
const field = (page: Page, name: string) =>
  bar(page).getByRole("button", { name: new RegExp(`^${name}`) })
const tooltip = (page: Page) => page.getByRole("tooltip")

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(720, 450)
}

async function drag(
  page: Page,
  from: readonly [number, number],
  to: readonly [number, number],
  lift = true
) {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 8 })
  if (lift) await page.mouse.up()
}

/** Which of the modes is lit, and that it is the only one. */
async function expectMode(page: Page, name: (typeof MODES)[number]) {
  for (const mode of MODES)
    await expect(radio(page, mode)).toBeChecked({ checked: mode === name })
}

for (const width of [1440, 1280])
  test(`every selection tool has the same bar in the same place at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openStudio(page)
    await expect(bar(page)).toHaveCount(0)
    // Signed out, the top edge says too much to share a 1280 window with the
    // bar, which stands below it there (40k).
    const y = width === 1440 ? 28 : 76
    let places: unknown
    for (const [key, name] of TOOLS) {
      await page.keyboard.press(key)
      await expect(radio(page, name)).toBeChecked()
      expect(await bar(page).boundingBox()).toEqual({
        x: (width - 636) / 2,
        y,
        width: 636,
        height: 46,
      })
      const now = await bar(page)
        .getByRole("radio")
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getBoundingClientRect().x)
        )
      expect(now).toHaveLength(TOOLS.length + MODES.length)
      places ??= now
      expect(now).toEqual(places)
    }
    await page.keyboard.press("b")
    await expect(bar(page)).toHaveCount(0)
  })

test("the keys held light the mode they ask for", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("m")
  await expectMode(page, "Replace selection")
  await page.keyboard.down("Shift")
  await expectMode(page, "Add to selection")
  await page.keyboard.down("Alt")
  await expectMode(page, "Intersect with selection")
  await page.keyboard.up("Shift")
  await expectMode(page, "Subtract from selection")
  await page.keyboard.up("Alt")
  await expectMode(page, "Replace selection")
})

test("a mode picked holds for every tool, and held keys go before it", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("m")
  await drag(page, [300, 300], [500, 400])
  await expect(field(page, "Feather")).toBeEnabled()

  await radio(page, "Subtract from selection").click()
  await expectMode(page, "Subtract from selection")
  await page.keyboard.press("Shift+m")
  await expectMode(page, "Subtract from selection")
  // The whole of what there was goes, by the picked mode alone.
  await page.keyboard.press("m")
  await drag(page, [250, 250], [600, 500])
  await expect(field(page, "Feather")).toBeDisabled()

  // And the keys still say otherwise for one shape.
  await page.keyboard.down("Shift")
  await expectMode(page, "Add to selection")
  await drag(page, [300, 300], [500, 400])
  await page.keyboard.up("Shift")
  await expectMode(page, "Subtract from selection")
  await expect(field(page, "Feather")).toBeEnabled()
})

test("a shape keeps the mode it was begun in", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("m")
  await page.keyboard.down("Shift")
  await drag(page, [300, 300], [500, 400], false)
  // The shape stops being square; it does not turn into a new selection.
  await page.keyboard.up("Shift")
  await expectMode(page, "Add to selection")
  await page.mouse.up()
  await expectMode(page, "Replace selection")
})

test("the wand sets its tolerance and what it samples in the bar", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("w")
  await expect(field(page, "Feather")).toHaveCount(0)
  await expect(page.getByTestId("bar-tip")).toHaveCount(0)

  await expect(field(page, "Tolerance")).toHaveText("Tolerance32")
  await field(page, "Tolerance").click()
  const amount = page
    .getByRole("dialog", { name: "Tolerance" })
    .getByRole("textbox", { name: "Tolerance" })
  await amount.fill("90")
  await amount.press("Enter")
  await page.keyboard.press("Escape")
  await expect(field(page, "Tolerance")).toHaveText("Tolerance90")

  await expect(field(page, "Sample")).toHaveText("SampleActive layer")
  await field(page, "Sample").click()
  await expect(page.getByRole("menuitemradio")).toHaveText([
    "Active layer",
    "All layers",
  ])
  await page.getByRole("menuitemradio", { name: "All layers" }).click()
  await expect(field(page, "Sample")).toHaveText("SampleAll layers")
})

test("Feather opens its card, and reads how soft the selection is", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("m")
  // Nothing to soften yet, and the bar says what to do about it.
  await expect(field(page, "Feather")).toBeDisabled()
  await expect(page.getByTestId("bar-tip")).toContainText("Select all")
  await field(page, "Feather").hover()
  await expect(
    tooltip(page).filter({ hasText: "Needs a selection" })
  ).toBeVisible()
  const card = page.getByRole("dialog", { name: "Feather selection" })
  await field(page, "Feather").click({ force: true })
  await expect(card).toHaveCount(0)

  await drag(page, [300, 300], [600, 600])
  await expect(field(page, "Feather")).toHaveText("Feather0 px")
  await expect(page.getByTestId("bar-tip")).toContainText(/Add.*Subtract/)
  await field(page, "Feather").click()
  await expect(card).toBeVisible()
  const radius = card.getByRole("textbox", { name: "Radius" })
  await radius.fill("12")
  await radius.press("Enter")
  await expect(card).toHaveCount(0)
  await expect(field(page, "Feather")).toHaveText("Feather12 px")

  // A new selection is a hard one, and undoing it brings the soft one back.
  await drag(page, [700, 300], [900, 500])
  await expect(field(page, "Feather")).toHaveText("Feather0 px")
  await page.keyboard.press("ControlOrMeta+z")
  await expect(field(page, "Feather")).toHaveText("Feather12 px")
})

test("the bar is three stops of the Tab key, and arrows walk each", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("m")
  await drag(page, [300, 300], [500, 400])
  await radio(page, "Rectangle selection").focus()
  await page.keyboard.press("ArrowRight")
  await expect(radio(page, "Ellipse selection")).toBeFocused()
  // Walking past a tool does not take it up.
  await expect(radio(page, "Rectangle selection")).toBeChecked()
  await page.keyboard.press("ArrowRight")
  await expect(radio(page, "Lasso")).toBeFocused()
  await expect(tooltip(page).filter({ hasText: "Lasso" })).toBeVisible()

  await page.keyboard.press("Tab")
  await expect(radio(page, "Replace selection")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(radio(page, "Add to selection")).toBeFocused()
  await expectMode(page, "Replace selection")
  await page.keyboard.press("Enter")
  await expectMode(page, "Add to selection")
  await page.keyboard.press("Tab")
  await expect(field(page, "Feather")).toBeFocused()
})

test("the top edge keeps clear of the bar at 1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openStudio(page)
  await page.keyboard.press("m")
  await page.mouse.move(100, 8)
  const top = page.getByTestId("edge-top")
  await expect(top).toHaveAttribute("data-shown", "true")
  const name = top.getByRole("button", { name: "Untitled", exact: true })
  await expect(name).toBeVisible()
  const { x, width } = (await name.boundingBox())!
  expect(x + width).toBeLessThan((await bar(page).boundingBox())!.x)
})
