import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * The palette reaches every command in the studio's registry by name: what
 * it runs is observed where the artist would see it change.
 */
async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

async function openPalette(page: Page) {
  await page.keyboard.press("ControlOrMeta+k")
  const search = page.getByRole("combobox", { name: "Search commands" })
  await expect(search).toBeFocused()
  return search
}

test("typing a command's name and pressing Enter runs it", async ({ page }) => {
  await openStudio(page)
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  await expect(eraser).toHaveAttribute("aria-pressed", "false")

  const search = await openPalette(page)
  await search.fill("ers tl")
  const options = page.getByRole("option")
  await expect(options.first()).toContainText("Eraser tool")
  await expect(options.first()).toContainText("E")
  await page.keyboard.press("Enter")

  await expect(search).toBeHidden()
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
})

test("nothing typed lists the last five commands run, remembered over a reload", async ({
  page,
}) => {
  await openStudio(page)
  const search = await openPalette(page)
  const options = page.getByRole("option")
  await expect(
    page.getByText("Commands you run are listed here.")
  ).toBeVisible()
  await expect(options).toHaveCount(0)
  await page.keyboard.press("Escape")

  const run = [
    "Rotate left",
    "Rotate right",
    "Zoom in",
    "Zoom out",
    "Reset view",
    "Flip canvas horizontally",
  ]
  for (const label of run) {
    await openPalette(page)
    await search.fill(label)
    await expect(options.first()).toContainText(label)
    await page.keyboard.press("Enter")
    await expect(search).toBeHidden()
  }

  await page.reload()
  await openStudio(page)
  await openPalette(page)
  await expect(page.getByText("Recent", { exact: true })).toBeVisible()
  await expect(options).toHaveText(
    run
      .slice(1)
      .reverse()
      .map((label) => new RegExp(`^${label}View`))
  )
})

test("the sheet hangs 120 from the top at 560 wide and only its foot moves", async ({
  page,
}) => {
  await openStudio(page)
  const search = await openPalette(page)
  const sheet = page.getByRole("dialog", { name: "Command palette" })
  const { width } = page.viewportSize()!
  // Still once it has risen into place.
  await expect
    .poll(async () => (await sheet.boundingBox())!.y)
    .toBeCloseTo(120, 1)
  const heights: number[] = []
  for (const query of ["watercolour", "re", "nodes"]) {
    await search.fill(query)
    const box = (await sheet.boundingBox())!
    expect(box).toMatchObject({ x: (width - 560) / 2, y: 120, width: 560 })
    heights.push(box.height)
  }
  expect(heights).toEqual(heights.toSorted((a, b) => a - b))
  // No scrim: the painting is as it was.
  await expect(page.locator('[data-slot="dialog-overlay"]')).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)"
  )
})

test("hovering a row selects it, and the arrows go on from there", async ({
  page,
}) => {
  await openStudio(page)
  // Something for Brightness/contrast to work on, or it can't run.
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(600, 300, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()
  const search = await openPalette(page)
  await search.fill("br")
  const row = (name: RegExp) => page.getByRole("option", { name })
  await expect(row(/^Brush tool/)).toHaveAttribute("aria-selected", "true")
  await row(/^Clean brush/).hover()
  await expect(row(/^Clean brush/)).toHaveAttribute("aria-selected", "true")
  await expect(row(/^Brush tool/)).toHaveAttribute("aria-selected", "false")
  await page.keyboard.press("ArrowUp")
  await expect(row(/^Brightness/)).toHaveAttribute("aria-selected", "true")
})

test("what can't run says why, comes last and is passed over", async ({
  page,
}) => {
  await openStudio(page)
  const search = await openPalette(page)
  await search.fill("re")
  const options = page.getByRole("option")
  const redo = page.getByRole("option", { name: /^Redo/ })
  await expect(redo).toContainText("Nothing to redo")
  await expect(redo).toHaveAttribute("aria-disabled", "true")
  const count = await options.count()
  const refused = page.locator('[role="option"][aria-disabled="true"]')
  const cannot = await refused.count()
  await expect(
    page.getByText(`${count} commands · ${cannot} not available right now`)
  ).toBeVisible()

  // Neither the pointer nor the arrows land on one: up from the first row is
  // the last that can run.
  await redo.hover()
  await expect(options.first()).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("ArrowUp")
  await expect(options.nth(count - cannot - 1)).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await redo.click({ force: true })
  await expect(search).toBeVisible()
})

test("no match says so and where the thing lives", async ({ page }) => {
  await openStudio(page)
  const search = await openPalette(page)
  await search.fill("watercolour")
  const status = page.getByRole("dialog").getByRole("status")
  await expect(status).toContainText("No commands match “watercolour”.")
  await expect(status).toContainText(
    "Brushes live in the brush library: press B, then pick one."
  )
  await search.fill("colour")
  await expect(status).toContainText("Colours live in the colour picker")
})

test("a disabled Undo says why in its tooltip", async ({ page }) => {
  await openStudio(page)
  await page.getByRole("button", { name: "Undo" }).hover()
  await expect(page.getByRole("tooltip")).toContainText("Nothing to undo")
})

test("the palette's own keybind closes it", async ({ page }) => {
  await openStudio(page)
  const search = await openPalette(page)
  await page.keyboard.press("ControlOrMeta+k")
  await expect(search).toBeHidden()
})

test("an unavailable command is disabled and does not run", async ({
  page,
}) => {
  await openStudio(page)
  const search = await openPalette(page)
  await search.fill("remove mask")
  const option = page.getByRole("option", { name: /Remove mask/ })
  await expect(option).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("Enter")
  await expect(search).toBeVisible()
})

test("keys pressed right after Escape reach the canvas", async ({ page }) => {
  await openStudio(page)
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  await openPalette(page)
  await page.keyboard.press("Escape")
  await page.keyboard.press("e")
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
})

test("the palette takes typing again after preferences opened from it closes", async ({
  page,
}) => {
  await openStudio(page)
  const search = await openPalette(page)
  await search.fill("preferences")
  await page.keyboard.press("Enter")
  const preferences = page.getByRole("dialog", { name: "Preferences" })
  await expect(preferences).toBeVisible()
  // Straight on, while preferences is still animating out: an artist does
  // not wait for a fade before reaching for the next key.
  await page.keyboard.press("Escape")
  const again = await openPalette(page)
  await expect(preferences).toBeHidden()
  await page.keyboard.type("clear layer")
  await expect(again).toHaveValue("clear layer")
  await page.keyboard.press("Escape")
  await expect(again).toBeHidden()
})

test("a palette key that is a plain letter is typed into the search, not a close", async ({
  page,
}) => {
  await openStudio(page)
  // Bound to Q as well as its default, from preferences.
  const search = await openPalette(page)
  await search.fill("preferences")
  await page.keyboard.press("Enter")
  const preferences = page.getByRole("dialog", { name: "Preferences" })
  await preferences
    .getByRole("button", { name: "Add a shortcut for Command palette" })
    .click()
  await page.keyboard.press("q")
  await page.keyboard.press("Escape")
  await expect(preferences).toBeHidden()

  // Q opens it from the canvas, and is then a letter like any other.
  await page.keyboard.press("q")
  await expect(search).toBeFocused()
  await page.keyboard.type("quick q")
  await expect(search).toHaveValue("quick q")
  await expect(search).toBeVisible()

  // The modifier chord still closes it from the search, and so does Escape.
  await page.keyboard.press("ControlOrMeta+k")
  await expect(search).toBeHidden()
  await page.keyboard.press("q")
  await expect(search).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(search).toBeHidden()
})
