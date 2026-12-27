import { expect, test, showLayers, openBrushCard } from "./studio-test"

test("the eraser leaves a trail while it is down, and the trail fades once it lifts", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const path = page.getByTestId("eraser-trail").locator("path")
  const drawn = async () => !!(await path.getAttribute("d"))
  const canvas = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  const x = canvas.x + canvas.width / 2
  const y = canvas.y + canvas.height / 2

  // The brush leaves its own mark, so it draws no trail.
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) await page.mouse.move(x + i * 15, y)
  expect(await drawn()).toBe(false)
  await page.mouse.up()

  await page.keyboard.press("e")
  await expect(
    page.getByRole("button", { name: "Eraser tool" })
  ).toHaveAttribute("aria-pressed", "true")
  await page.mouse.move(x, y + 60)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) await page.mouse.move(x + i * 15, y + 60)
  await expect.poll(drawn).toBe(true)
  await page.mouse.up()
  await expect.poll(drawn).toBe(false)
})

test("erasing on a vector layer is not turned away", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.keyboard.press("e")
  await expect(
    page.getByRole("button", { name: "Eraser tool" })
  ).toHaveAttribute("aria-pressed", "true")
  const canvas = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + 200)
  await page.mouse.down()
  await page.mouse.move(canvas.x + canvas.width / 2 + 80, canvas.y + 200)
  await page.mouse.up()
  await page.waitForTimeout(300)
  await expect(page.getByText("holds shapes")).toHaveCount(0)
})

test("on a vector layer the brush card says what the eraser takes, and E swaps it", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  await eraser.click()
  const card = await openBrushCard(page)
  const pixels = card.getByRole("radio", { name: "Pixels" })
  const shapes = card.getByRole("radio", { name: "Shapes" })
  await expect(pixels).toBeChecked()
  await shapes.click()
  await expect(shapes).toBeChecked()
  await page.keyboard.press("Escape")
  await page.keyboard.press("e")
  await openBrushCard(page)
  await expect(pixels).toBeChecked()
  // With the card open too, which shows it.
  await page.keyboard.press("e")
  await expect(shapes).toBeChecked()
  // Which a hand on the keyboard is told as well as one on the mouse.
  await shapes.focus()
  // By name, as the dot's own may still be fading out.
  await expect(
    page.getByRole("tooltip", { name: "Pixels or shapes E" })
  ).toBeVisible()
  await page.keyboard.press("Escape")
  // A second press of the button is not one of them.
  await eraser.click()
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
  await openBrushCard(page)
  await expect(shapes).toBeChecked()
  await page.keyboard.press("Escape")
  // The tip is still chosen beside it, not by the second press.
  await expect(
    page.getByRole("dialog", { name: "Choose an eraser" })
  ).toHaveCount(0)

  // Pixels are all there are to take from a paint layer.
  await page.getByRole("button", { name: "Add layer", exact: true }).click()
  await openBrushCard(page)
  await expect(card.getByRole("radiogroup", { name: "Erases" })).toHaveCount(0)
})
