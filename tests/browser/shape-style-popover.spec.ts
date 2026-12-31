import type { Page } from "@playwright/test"

import {
  expect,
  test,
  showLayers,
  brushDot,
  openBrushCard,
} from "./studio-test"
import { PNG } from "pngjs"

/**
 * The style panel under the vector bar's Fill and Outline chips (8c), on the
 * real studio: with an object selected it shows its own style and edits it in
 * place; with nothing selected it is what the shape tools give a new shape.
 */

/** The chip on the bar that opens the panel, by what the shape is filled with. */
const fillChip = (page: Page) => page.getByRole("button", { name: /^Fill: / })
const stylePanel = (page: Page) =>
  page.getByRole("dialog", { name: "Fill and outline" })

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  return (await canvas.boundingBox())!
}

/** One screen pixel, read off a screenshot of the page. */
async function screenPixel(page: Page, x: number, y: number) {
  const shot = PNG.sync.read(
    await page.screenshot({
      clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 },
    })
  )
  return Array.from(shot.data.slice(0, 3))
}

test("a selected object's fill colour and outline width change from the shape options", async ({
  page,
}) => {
  const box = await openStudio(page)
  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add vector layer" }).click()

  // A filled rectangle, left of where the shape options open.
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  const cx = box.x + box.width / 4
  const cy = box.y + box.height / 2
  await page.mouse.move(cx - 80, cy - 50)
  await page.mouse.down()
  await page.mouse.move(cx + 80, cy + 50, { steps: 8 })
  await page.mouse.up()
  // Both clear of the paper under the left edge, which would tint them.
  const inside = { x: cx + 60, y: cy }
  const outside = { x: cx + 86, y: cy }
  const paper = await screenPixel(page, outside.x, outside.y)

  // Nothing selected: the options are the tool's.
  const trigger = fillChip(page)
  await trigger.click()
  const options = stylePanel(page)
  await expect(
    options.getByRole("group", { name: "Object actions" })
  ).toHaveCount(0)
  await page.keyboard.press("Escape")

  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  await page.mouse.click(cx, cy)
  await trigger.click()
  await expect(
    options.getByRole("group", { name: "Object actions" })
  ).toBeVisible()
  await expect(options.getByRole("switch", { name: "Fill" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
  await expect(
    options.getByRole("switch", { name: "Outline", exact: true })
  ).toHaveAttribute("aria-checked", "false")
  // The actions are there, each named.
  const actions = options.getByRole("group", { name: "Object actions" })
  for (const name of [
    "Transform objects",
    "Duplicate objects",
    "Delete objects",
    "Bring to front",
    "Send to back",
  ])
    await expect(actions.getByRole("button", { name })).toBeVisible()

  // A new fill colour lands on the object as it is picked, and a run of
  // picks is one step to take back.
  const original = await screenPixel(page, inside.x, inside.y)
  await options.getByLabel("Fill colour").fill("#c0c000")
  await expect
    .poll(() => screenPixel(page, inside.x, inside.y))
    .toEqual([192, 192, 0])
  // Closed at once, before the pick's frame: the colour still lands.
  await options.getByLabel("Fill colour").fill("#00c040")
  await page.keyboard.press("Escape")
  await expect
    .poll(() => screenPixel(page, inside.x, inside.y))
    .toEqual([0, 192, 64])
  await page.keyboard.press("ControlOrMeta+z")
  await expect
    .poll(() => screenPixel(page, inside.x, inside.y))
    .toEqual(original)
  await page.keyboard.press("ControlOrMeta+Shift+z")
  await expect
    .poll(() => screenPixel(page, inside.x, inside.y))
    .toEqual([0, 192, 64])
  await trigger.click()

  // A fill-only object has no outline to colour until it has one.
  await expect(options.getByLabel("Outline colour")).toBeDisabled()

  // An outline, widened from the bar, reaches past the edge the fill stopped
  // at. The brush dot on the bottom edge is the same width.
  await options.getByRole("switch", { name: "Outline", exact: true }).click()
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: /^Width/ }).click()
  const width = page
    .getByRole("dialog", { name: "Outline width" })
    .getByRole("textbox", { name: "Width" })
  await width.fill("24")
  await width.press("Enter")
  await expect(width).toHaveValue("24")
  await page.keyboard.press("Escape")
  await expect(brushDot(page)).toHaveAccessibleName(/outline width 24 px/)

  // The colour last, with the options left open: a colour lands on the next
  // frame, and closing the options first would drop it.
  await trigger.click()
  await expect(
    options.getByRole("switch", { name: "Outline", exact: true })
  ).toHaveAttribute("aria-checked", "true")
  await options.getByLabel("Outline colour").fill("#c02000")
  await expect
    .poll(() => screenPixel(page, outside.x, outside.y))
    .toEqual([192, 32, 0])
  expect(paper).not.toEqual([192, 32, 0])

  // Delete takes the selected object away, as in every vector app.
  await page.keyboard.press("Escape")
  await page.keyboard.press("Delete")
  await expect.poll(() => screenPixel(page, inside.x, inside.y)).toEqual(paper)
})

test("the opacity slider sets a new shape's opacity, then the selected object's", async ({
  page,
}) => {
  const box = await openStudio(page)
  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add vector layer" }).click()
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  const paper = await screenPixel(page, cx, cy)

  // Lowered before drawing: the next shape is that see-through.
  const trigger = fillChip(page)
  await trigger.click()
  const options = stylePanel(page)
  const field = options.getByRole("textbox", { name: "Opacity" })
  await expect(field).toHaveValue("100")
  await field.fill("40")
  await field.press("Enter")
  await expect(field).toHaveValue("40")
  await page.keyboard.press("Escape")
  await page.mouse.move(cx - 80, cy - 50)
  await page.mouse.down()
  await page.mouse.move(cx + 80, cy + 50, { steps: 8 })
  await page.mouse.up()

  // Selected, the object shows its own opacity, and the slider moves it on
  // the canvas as it goes.
  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  await page.mouse.click(cx, cy)
  await expect.poll(() => screenPixel(page, cx, cy)).not.toEqual(paper)
  const drawn = await screenPixel(page, cx, cy)
  await trigger.click()
  await expect(
    options.getByRole("group", { name: "Object actions" })
  ).toBeVisible()
  await expect(field).toHaveValue("40")
  const slider = options.getByRole("slider", { name: "Opacity" })
  await slider.focus()
  for (let i = 0; i < 5; i++) await slider.press("ArrowRight")
  await expect(field).toHaveValue("45")
  await expect.poll(() => screenPixel(page, cx, cy)).not.toEqual(drawn)

  // The whole run is one step to take back.
  await page.keyboard.press("Escape")
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => screenPixel(page, cx, cy)).toEqual(drawn)
  await trigger.click()
  await expect(field).toHaveValue("40")
})

test("with a vector tool in hand the size setting is the outline width", async ({
  page,
}) => {
  await openStudio(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()

  // The size setting now reads the width a vector stroke is drawn at.
  const dot = brushDot(page)
  await expect(dot).toHaveAccessibleName(/size 4 px/)
  const field = (await openBrushCard(page)).getByRole("textbox", {
    name: "Size",
    exact: true,
  })
  await field.fill("9")
  await field.press("Enter")
  await page.keyboard.press("Escape")
  await expect(dot).toHaveAccessibleName(/size 9 px/)

  // A shape tool's bar reads the same width.
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  await fillChip(page).click()
  await stylePanel(page).getByRole("switch", { name: "Outline" }).click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: /^Width/ })).toHaveText(/9 px/)

  // Back to the pixel brush, the setting is its size again.
  await page.getByRole("button", { name: "Brush tool", exact: true }).click()
  await expect(dot).not.toHaveAccessibleName(/size 9 px/)
})

test("two curves selected whole join from the objects' actions", async ({
  page,
}) => {
  const box = await openStudio(page)
  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add vector layer" }).click()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.getByRole("radio", { name: "Pen", exact: true }).click()
  for (const dy of [-40, 40]) {
    for (const dx of [-60, 60]) {
      await page.mouse.move(cx + dx, cy + dy)
      await page.mouse.down()
      await page.mouse.up()
    }
    await page.keyboard.press("Enter")
  }
  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  // A band round both curves selects them.
  await page.mouse.move(cx - 100, cy - 80)
  await page.mouse.down()
  await page.mouse.move(cx + 100, cy + 80, { steps: 8 })
  await page.mouse.up()
  await fillChip(page).click()
  const actions = page
    .getByRole("dialog", { name: "Fill and outline" })
    .getByRole("group", { name: "Object actions" })
  await expect(
    actions.getByRole("button", { name: "Join curves", exact: true })
  ).toBeEnabled()
  await actions
    .getByRole("button", { name: "Join curves with a segment" })
    .click()
  // One curve left, so it can now only be closed.
  await expect(
    actions.getByRole("button", { name: "Join curves with a segment" })
  ).toBeEnabled()
})
