import { readFile } from "node:fs/promises"

import type { Page } from "@playwright/test"

import {
  currentBrush,
  expect,
  hideLayers,
  openBrushEditor,
  openBrushLibrary,
  showLayers,
  test,
} from "./studio-test"

/**
 * The brush editor on the vector brush (app redesign 39a–39p): the sheet the
 * other brushes are edited in, what is off in it, and what saving keeps.
 */

async function start(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await hideLayers(page)
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
}

async function pick(page: Page, name: string) {
  const library = await openBrushLibrary(page)
  await library.getByRole("searchbox").fill(name)
  await library
    .getByRole("button", { name: `Paint with ${name}`, exact: true })
    .click()
  // The first Escape ends the search, the next closes the library.
  await expect(async () => {
    await page.keyboard.press("Escape")
    await expect(library).toBeHidden({ timeout: 500 })
  }).toPass()
}

test("a built-in vector brush is saved as a new one only", async ({ page }) => {
  await start(page)
  await pick(page, "Dip pen")
  const editor = await openBrushEditor(page)
  const standing = editor.getByTestId("brush-standing")
  const save = editor.getByRole("button", { name: "Save", exact: true })
  const saveAsNew = editor.getByRole("button", { name: "Save as new" })
  const reset = editor.getByRole("button", { name: "Reset to saved" })
  await expect(standing).toHaveText("Built-in")
  await expect(save).toHaveCount(0)
  await expect(saveAsNew).toHaveAttribute("aria-disabled", "true")
  await expect(reset).toHaveAttribute("aria-disabled", "true")

  const preview = editor.getByTestId("brush-preview")
  const drawn = () =>
    preview.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
  const before = await drawn()
  const taper = editor.getByRole("textbox", { name: "Start taper" })
  const was = await taper.inputValue()
  await taper.fill("45")
  await taper.press("Enter")
  await expect(standing).toHaveText("Built-in · Edited")
  await expect(
    editor.getByRole("img", { name: "Start taper changed" })
  ).toBeVisible()
  await expect.poll(drawn).not.toBe(before)

  await reset.click()
  await expect(taper).toHaveValue(was)
  await expect(standing).toHaveText("Built-in")

  await taper.fill("45")
  await taper.press("Enter")
  await saveAsNew.click()
  await expect(standing).toHaveText("")
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose vector brush: Dip pen copy"
  )
  await expect(save).toHaveAttribute("aria-disabled", "true")
})

test("what does not reach the brush is off, not hidden", async ({ page }) => {
  await start(page)
  await pick(page, "Fineliner")
  const editor = await openBrushEditor(page)
  const slider = (name: string) => editor.getByRole("slider", { name })
  const pressure = editor.getByRole("switch", {
    name: "Pressure controls width",
  })
  const driven = ["Pressure curve", "Velocity thinning", "Minimum width"]

  await expect(pressure).not.toBeChecked()
  for (const name of driven)
    await expect(slider(name)).toHaveAttribute("data-disabled", "")
  await expect(slider("Start taper")).not.toHaveAttribute("data-disabled")
  await pressure.click()
  for (const name of driven)
    await expect(slider(name)).not.toHaveAttribute("data-disabled")

  // A nib's edge is the minimum width, set under Nib.
  await editor.getByRole("tab", { name: "Nib" }).click()
  await expect(slider("Nib angle")).toHaveAttribute("data-disabled", "")
  await editor
    .getByRole("switch", { name: "Draw with a calligraphy nib" })
    .click()
  await expect(slider("Nib angle")).not.toHaveAttribute("data-disabled")
  await editor.getByRole("tab", { name: "Width" }).click()
  await expect(slider("Minimum width")).toHaveAttribute("data-disabled", "")

  await editor.getByRole("button", { name: "Close brush editor" }).click()
  await pick(page, "Vine")
  await openBrushEditor(page)
  await expect(
    editor.getByText("Only pressure and thinning reach a pattern’s width.")
  ).toBeVisible()
  await expect(slider("Start taper")).toHaveAttribute("data-disabled", "")
  for (const cap of await editor
    .getByRole("radiogroup", { name: "Caps" })
    .getByRole("radio")
    .all())
    await expect(cap).toBeDisabled()
  await editor.getByRole("tab", { name: "Pattern" }).click()
  await expect(
    editor.getByRole("combobox", { name: "Spine axis" })
  ).toBeDisabled()
  await expect(
    editor.getByText("A built-in pattern keeps no shapes", { exact: false })
  ).toBeVisible()
})

test("small spacings and sizes can be set from the keys", async ({ page }) => {
  await start(page)
  await pick(page, "Leaves")
  const editor = await openBrushEditor(page)
  await editor.getByRole("tab", { name: "Scatter" }).click()
  for (const [name, least] of [
    ["Spacing", 10],
    ["Size", 5],
    ["Offset jitter", 0],
  ] as const) {
    const slider = editor.getByRole("slider", { name, exact: true })
    const field = editor.getByRole("textbox", { name, exact: true })
    await slider.press("Home")
    await expect(field).toHaveValue(String(least))
    // Every press moves it, and by no more than one per cent down here.
    for (const step of [1, 2, 3]) {
      await slider.press("ArrowRight")
      await expect(field).toHaveValue(String(least + step))
    }
    await slider.press("ArrowLeft")
    await expect(field).toHaveValue(String(least + 2))
  }
})

test("shapes already drawn keep the brush they were drawn with", async ({
  page,
}) => {
  await start(page)
  await pick(page, "Dip pen")
  const box = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  const stroke = async (y: number) => {
    await page.mouse.move(box.x + 200, box.y + y)
    await page.mouse.down()
    await page.mouse.move(box.x + 400, box.y + y, { steps: 8 })
    await page.mouse.up()
  }
  await stroke(200)
  const editor = await openBrushEditor(page)
  const taper = editor.getByRole("textbox", { name: "Start taper" })
  await taper.fill("45")
  await taper.press("Enter")
  // The sheet is beside the painting, and the next stroke has the edit.
  await stroke(300)
  await editor.getByRole("button", { name: "Close brush editor" }).click()

  await page
    .getByRole("button", { name: "Share & export", exact: true })
    .click()
  await page.getByRole("radio", { name: "SVG" }).check()
  await page.getByRole("switch", { name: "Keep brush settings" }).check()
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export SVG" }).click(),
  ])
  const svg = await readFile(await download.path(), "utf8")
  const tapers = [...svg.matchAll(/<g data-vector-brush="([^"]+)"/g)].map(
    ([, brush]) =>
      JSON.parse(brush.replaceAll("&quot;", '"')).definition.params.taper.start
  )
  expect(tapers).toHaveLength(2)
  expect(tapers[0]).not.toBe(0.45)
  expect(tapers[1]).toBe(0.45)
})

test("the sheet shows the brush the bottom edge names", async ({ page }) => {
  await start(page)
  const editor = await openBrushEditor(page)
  await expect(editor.getByRole("tab")).toHaveText(["Width", "Texture", "Nib"])

  // No other vector tool has a brush to shape.
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  await expect(editor).toHaveCount(0)
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
  await expect(editor.getByRole("tab")).toHaveCount(3)

  await page.keyboard.press("Escape")
  await expect(editor).toHaveCount(0)
})

test("a new brush's only shape cannot be made a cap", async ({ page }) => {
  await start(page)
  const box = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x - 60, y - 10)
  await page.mouse.down()
  await page.mouse.move(x + 60, y + 10, { steps: 5 })
  await page.mouse.up()
  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  // On its edge: an unfilled shape is picked by its outline.
  await page.mouse.click(x - 60, y)
  await openBrushLibrary(page)
  await page
    .getByRole("button", { name: "Make pattern brush", exact: true })
    .click()

  const editor = page.getByRole("region", { name: "Brush editor" })
  await expect(editor.getByTestId("brush-standing")).toHaveText("New")
  await expect(editor.getByRole("button", { name: "Save as new" })).toHaveCount(
    0
  )
  const role = editor.getByRole("combobox", { name: "Shape 1 role" })
  await role.click()
  await page.getByRole("option", { name: /^Start cap/ }).click()
  await expect(editor.getByRole("alert")).toHaveText(
    "Shapes · One shape has to stay the tile."
  )
  await expect(role).toHaveText("Tile")
  await expect(role).toHaveAttribute("aria-invalid", "true")

  // The next change is past it.
  await editor.getByRole("radio", { name: "Repeat" }).click()
  await expect(editor.getByRole("alert")).toHaveCount(0)
})

test("a refusal stays while the painting beside it goes on", async ({
  page,
}) => {
  await start(page)
  const box = (await page
    .getByRole("img", { name: "Drawing canvas" })
    .boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.getByRole("radio", { name: "Rectangle", exact: true }).click()
  await page.mouse.move(x - 60, y - 10)
  await page.mouse.down()
  await page.mouse.move(x + 60, y + 10, { steps: 5 })
  await page.mouse.up()
  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  await page.mouse.click(x - 60, y)
  await openBrushLibrary(page)
  await page
    .getByRole("button", { name: "Make pattern brush", exact: true })
    .click()
  const editor = page.getByRole("region", { name: "Brush editor" })
  // Saved, it is one of the artist's own, with a row in the library.
  await editor.getByRole("button", { name: "Save", exact: true }).click()
  await expect(editor.getByTestId("brush-standing")).toHaveText("")
  await editor.getByRole("combobox", { name: "Shape 1 role" }).click()
  await page.getByRole("option", { name: /^End cap/ }).click()
  await page.mouse.move(x - 150, y + 80)
  await page.mouse.down()
  await page.mouse.move(x + 100, y + 80, { steps: 5 })
  await page.mouse.up()
  await expect(editor.getByRole("alert")).toHaveText(
    "Shapes · One shape has to stay the tile."
  )
})
