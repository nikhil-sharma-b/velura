import type { Page } from "@playwright/test"

import {
  brushCard,
  brushDot,
  expect,
  openBrushCard,
  openBrushEditor,
  hideLayers,
  paintChoice,
  showLayers,
  test,
} from "./studio-test"

/**
 * The bottom edge's brush dot and the card it opens (app redesign 02, 38): the
 * size, opacity and smoothing of whatever is in the hand, and then what that
 * tool alone needs.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

const field = (page: Page, name: string) =>
  brushCard(page).getByRole("textbox", { name, exact: true })

/** Where the card ends up, once it has risen into place. */
async function cardBox(page: Page) {
  await brushCard(page).evaluate((element) =>
    Promise.all(element.getAnimations().map((each) => each.finished))
  )
  return (await brushCard(page).boundingBox())!
}

const undo = (page: Page) => page.getByRole("button", { name: "Undo" })

async function stroke(page: Page) {
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(700, 340, { steps: 8 })
  await page.mouse.up()
}

test("the dot opens a card above it for size, opacity and smoothing", async ({
  page,
}) => {
  await openStudio(page)
  const edge = page.getByTestId("edge-bottom")
  await expect(edge.getByRole("slider")).toHaveCount(0)
  await brushDot(page).hover()
  await expect(page.getByRole("tooltip")).toHaveText("Brush settings[]")

  await openBrushCard(page)
  for (const [name, value] of [
    ["Size", "48"],
    ["Opacity", "60"],
    ["Smoothing", "25"],
  ]) {
    await field(page, name).fill(value)
    await field(page, name).press("Enter")
    await expect(field(page, name)).toHaveValue(value)
  }
  await expect(brushDot(page)).toHaveAccessibleName(
    "Brush settings: size 48 px, opacity 60%"
  )

  const box = await cardBox(page)
  const dot = (await brushDot(page).boundingBox())!
  expect(box.width).toBe(240)
  expect(box.x + box.width / 2).toBeCloseTo(dot.x + dot.width / 2, 0)
  expect(dot.y - (box.y + box.height)).toBeCloseTo(12, 0)
})

test("dragging the dot sideways resizes, with the size shown on the canvas", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushCard(page)
  await field(page, "Size").fill("32")
  await field(page, "Size").press("Enter")
  await page.keyboard.press("Escape")
  await expect(brushCard(page)).toBeHidden()

  const ring = page.getByTestId("size-cursor")
  await expect(ring).toBeHidden()
  const dot = (await brushDot(page).boundingBox())!
  const from = { x: dot.x + dot.width / 2, y: dot.y + dot.height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y, { steps: 5 })
  await expect(brushDot(page)).toHaveAccessibleName(/size 64 px/)
  await expect(ring).toBeVisible()
  const zoom =
    Number(
      await page.getByRole("textbox", { name: "Zoom level" }).inputValue()
    ) / 100
  const shown = (await ring.boundingBox())!
  expect(shown.width).toBeGreaterThan(64 * zoom - 1.5)
  expect(shown.width).toBeLessThan(64 * zoom + 1.5)
  expect(shown.x + shown.width / 2).toBeCloseTo(VIEW.width / 2, 0)

  // Back past where it started, and on: one drag, from one size.
  await page.mouse.move(from.x - 40, from.y, { steps: 5 })
  await expect(brushDot(page)).toHaveAccessibleName(/size 16 px/)
  await page.mouse.up()
  await expect(ring).toBeHidden()
  // It was a drag, so not a press as well.
  await expect(brushCard(page)).toHaveCount(0)
  await brushDot(page).click()
  await expect(brushCard(page)).toBeVisible()
})

test("the brackets size the brush with the card open", async ({ page }) => {
  await openStudio(page)
  await openBrushCard(page)
  await field(page, "Size").fill("20")
  await field(page, "Size").press("Enter")
  await page.keyboard.press("]")
  await expect(field(page, "Size")).toHaveValue("23")
  await page.keyboard.press("[")
  await expect(field(page, "Size")).toHaveValue("20")
})

test("Escape closes the card, and so does a stroke, which lands", async ({
  page,
}) => {
  await openStudio(page)
  await brushDot(page).focus()
  await page.keyboard.press("Enter")
  await expect(brushCard(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(brushCard(page)).toBeHidden()
  await expect(brushDot(page)).toBeFocused()

  await openBrushCard(page)
  await expect(undo(page)).toBeDisabled()
  await stroke(page)
  await expect(brushCard(page)).toBeHidden()
  await expect(undo(page)).toBeEnabled()
})

test("a stroke sets what is still being typed in the card, and lands whole", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushCard(page)
  await field(page, "Size").fill("48")
  await stroke(page)
  await expect(brushDot(page)).toHaveAccessibleName(/size 48 px/)
  await expect(undo(page)).toBeEnabled()
})

test("Escape drops what is half typed in the card", async ({ page }) => {
  await openStudio(page)
  await openBrushCard(page)
  await field(page, "Size").fill("48")
  await field(page, "Size").press("Enter")
  await field(page, "Size").fill("9")
  await page.keyboard.press("Escape")
  await expect(brushCard(page)).toHaveCount(0)
  await expect(brushDot(page)).toHaveAccessibleName(/size 48 px/)
})

test("a finger drags the dot, and a key opens the card after it", async ({
  page,
}) => {
  await openStudio(page)
  const before = (await brushDot(page).getAttribute("aria-label"))!
  const dot = (await brushDot(page).boundingBox())!
  const y = dot.y + dot.height / 2
  const touch = await page.context().newCDPSession(page)
  const send = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y }],
    })
  const x = dot.x + dot.width / 2
  await send("touchStart", x)
  for (let step = 1; step <= 6; step++) await send("touchMove", x + step * 10)
  await send("touchEnd")
  await expect(brushDot(page)).not.toHaveAccessibleName(before)
  await expect(brushCard(page)).toHaveCount(0)

  await brushDot(page).focus()
  await page.keyboard.press("Enter")
  await expect(brushCard(page)).toBeVisible()
})

test("the card goes with its edge, and does not come back with it", async ({
  page,
}) => {
  await openStudio(page)
  for (const key of ["`", "f"]) {
    await openBrushCard(page)
    await page.keyboard.press(key)
    await expect(brushCard(page)).toBeHidden()
    await page.keyboard.press(key)
    await expect(brushDot(page)).toBeVisible()
    await expect(brushCard(page)).toBeHidden()
  }
})

test("a wet brush adds its load and what it samples", async ({ page }) => {
  await openStudio(page)
  const card = brushCard(page)
  await openBrushCard(page)
  await expect(card.getByText("Brush load")).toHaveCount(0)
  await expect(card.getByRole("radiogroup", { name: "Sample" })).toHaveCount(0)
  const dry = await cardBox(page)
  await page.keyboard.press("Escape")

  const editor = await openBrushEditor(page)
  await editor.getByRole("tab", { name: "Rendering" }).click()
  await paintChoice(editor, "Wet").click()
  await editor.getByRole("button", { name: "Close brush editor" }).click()

  await openBrushCard(page)
  await expect(card.getByLabel("Brush load")).toHaveText("Clean")
  const clean = card.getByRole("button", { name: "Clean brush" })
  await expect(clean).toHaveAttribute("aria-disabled", "true")
  await clean.hover()
  await expect(page.getByRole("tooltip")).toHaveText(
    "Undo leaves the brush load as it is"
  )
  // Taller, from the same foot.
  const wet = await cardBox(page)
  expect(wet.height).toBeGreaterThan(dry.height)
  expect(wet.y + wet.height).toBeCloseTo(dry.y + dry.height, 0)

  // It keeps what it picks up only once it is told to.
  const after = card.getByRole("switch", { name: "Clean after each stroke" })
  await expect(after).toBeChecked()
  await after.click()
  await expect(after).not.toBeChecked()
  // Paint to pick up, then a stroke through it.
  await stroke(page)
  await stroke(page)
  await openBrushCard(page)
  await expect(card.getByLabel("Brush load")).toHaveText("Dirty")
  await clean.click()
  await expect(card.getByLabel("Brush load")).toHaveText("Clean")
  await expect(clean).toHaveAttribute("aria-disabled", "true")

  const all = card.getByRole("radio", { name: "All layers" })
  await expect(card.getByRole("radio", { name: "Active layer" })).toBeChecked()
  await all.click()
  await expect(all).toBeChecked()
})

test("smudge has a strength in place of opacity, and samples but not into a mask", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Smudge tool" }).click()
  const card = await openBrushCard(page)
  await expect(field(page, "Opacity")).toHaveCount(0)
  await field(page, "Strength").fill("40")
  await field(page, "Strength").press("Enter")
  await expect(brushDot(page)).toHaveAccessibleName(/strength 40%$/)
  const sample = card.getByRole("radiogroup", { name: "Sample" })
  await expect(sample).toBeVisible()
  await expect(card.getByText("Brush load")).toHaveCount(0)
  await page.keyboard.press("Escape")

  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add mask" }).click()
  await layers.getByTestId("thumbnail-Layer 1 mask").click()
  await openBrushCard(page)
  await expect(field(page, "Strength")).toBeVisible()
  await expect(sample).toHaveCount(0)
})

test("the last row edits the brush, or says what is in the hand instead", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openBrushEditor(page)
  await expect(brushCard(page)).toBeHidden()
  // Open already, it stays open.
  await openBrushEditor(page)
  await expect(editor).toBeVisible()

  await page.getByRole("button", { name: "Eraser tool" }).click()
  await expect(editor).toHaveCount(0)
  const row = (await openBrushCard(page)).getByRole("button", {
    name: /^Edit brush…/,
  })
  await expect(row).toHaveAttribute("aria-disabled", "true")
  await expect(row).toHaveText("Edit brush…Eraser")
  // It can be found, so Playwright has to be told to press it all the same.
  await row.click({ force: true })
  await expect(brushCard(page)).toBeVisible()
  await page.keyboard.press("Escape")

  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  await openBrushCard(page)
  await expect(row).toHaveText("Edit brush…Vector tool")
  await expect(row).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("Escape")

  // The vector brush is edited in the same sheet, built-in as it is.
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
  await openBrushEditor(page)
  await expect(editor.getByRole("tab")).toHaveText(["Width", "Texture", "Nib"])
  await expect(brushCard(page)).toBeHidden()
})

test("the edge's row stays where it is, whatever is in the hand", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await hideLayers(page)
  const places = async () =>
    page
      .getByTestId("edge-bottom")
      .getByRole("button")
      .evaluateAll((all) =>
        all.map((button) => {
          const { x, y, width, height } = button.getBoundingClientRect()
          return [x, y, width, height].map(Math.round).join(" ")
        })
      )
  const brush = await places()
  // Pin, brush, five swatches, dot; fit to screen.
  expect(brush).toHaveLength(9)
  for (const [role, tool] of [
    ["button", "Eraser tool"],
    ["button", "Smudge tool"],
    ["radio", "Vector brush"],
    ["radio", "Rectangle"],
    // Last, as its own bar takes the place of the vector tools'.
    ["button", "Select"],
  ] as const) {
    await page.getByRole(role, { name: tool, exact: true }).click()
    expect(await places(), tool).toEqual(brush)
  }
  await openBrushCard(page)
  expect(await places()).toEqual(brush)
})

test("a click on the zoom takes the next number typed", async ({ page }) => {
  await openStudio(page)
  const zoom = page.getByRole("textbox", { name: "Zoom level" })
  await zoom.click()
  await page.keyboard.type("150")
  await page.keyboard.press("Enter")
  await expect(zoom).toHaveValue("150")
  const fit = page.getByRole("button", { name: "Fit canvas to window" })
  await fit.hover()
  await expect(page.getByRole("tooltip")).toHaveText("Fit canvas to window0")
  await fit.click()
  await expect(zoom).not.toHaveValue("150")
})

test("a click on a swatch paints with it, and marks it as the current one", async ({
  page,
}) => {
  await openStudio(page)
  const colours = page.getByRole("group", { name: "Colours" })
  await colours.getByRole("button", { name: "Paint with #9aa38e" }).click()
  await expect(
    colours.getByRole("button", { name: "Colour", exact: true })
  ).toHaveCSS("background-color", "rgb(154, 163, 142)")
  await expect(
    colours.getByRole("button", { name: "Paint with #9aa38e" })
  ).toHaveCount(0)
})
