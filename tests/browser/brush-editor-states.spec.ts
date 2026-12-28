import type { Locator, Page, Route } from "@playwright/test"

import {
  currentBrush,
  expect,
  test,
  openBrushEditor,
  openBrushLibrary,
  paintChoice,
} from "./studio-test"
import { PNG } from "pngjs"

/**
 * What the brush editor shows between one brush and the next (redesign 08): the
 * one Paint switch, a tab that outgrows the sheet, the line under each jitter
 * slider, and textures that are read or fetched while the artist watches.
 */

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

async function pick(page: Page, name: string) {
  const library = await openBrushLibrary(page)
  await library
    .getByRole("button", { name: `Paint with ${name}`, exact: true })
    .click()
  await expect(library).toHaveCount(0)
}

/** The editor on a tab, once it has slid in and can be measured. */
async function openTab(page: Page, tab: string) {
  const editor = await openBrushEditor(page)
  await editor.getByRole("tab", { name: tab }).click()
  await editor.evaluate((element) =>
    Promise.all(
      element
        .closest("aside")!
        .getAnimations()
        .map((each) => each.finished)
    )
  )
  return editor
}

const slider = (editor: Locator, name: string) =>
  editor.getByRole("slider", { name, exact: true })

async function type(editor: Locator, name: string, value: string) {
  const field = editor.locator(`input[aria-label="${name}"]`)
  await field.fill(value)
  await field.press("Enter")
}

const picture = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: PNG.sync.write(new PNG({ width: 8, height: 8 })),
})

/** Pictures are read only once `read()` is called. */
async function holdPictures(page: Page) {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap.bind(window)
    const go = new Promise<void>((done) =>
      Object.assign(window, { readPictures: done })
    )
    window.createImageBitmap = async (...args: [ImageBitmapSource]) => {
      await go
      return decode(...args)
    }
  })
  return () =>
    page.evaluate(() =>
      (window as unknown as { readPictures(): void }).readPictures()
    )
}

/** The textures shipped with the app are answered only once told how. */
async function holdTextures(page: Page) {
  let settle!: (answer: "arrive" | "fail") => void
  const answer = new Promise<"arrive" | "fail">((done) => (settle = done))
  await page.route(/\/brushes\/krita\//, async (route: Route) => {
    if ((await answer) === "arrive") await route.continue()
    else await route.abort()
  })
  return settle
}

test("one Paint switch says what the brush does, and Wet comes back as it was left", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openTab(page, "Rendering")
  const paint = editor.getByRole("radiogroup", { name: "Paint" })
  const choose = (name: "Dry" | "Wet" | "Fluid" | "Blot") =>
    paintChoice(editor, name).click()
  await expect(paint.getByRole("radio")).toHaveText([
    "Dry",
    "Wet",
    "Fluid",
    "Blot",
  ])
  await expect(paintChoice(editor, "Dry")).toBeChecked()
  await expect(paint).toHaveAccessibleDescription(
    "Lays paint that stays where it is put"
  )

  await choose("Wet")
  await expect(paint).toHaveAccessibleDescription(
    "Lays colour and drags the paint under it along"
  )
  await type(editor, "Pickup", "80")

  // Fluid and Blot have none of it, and give it back.
  await choose("Fluid")
  await expect(paint).toHaveAccessibleDescription(
    "Lays water and pigment that run until they dry"
  )
  await expect(slider(editor, "Pickup")).toHaveCount(0)
  await choose("Blot")
  await expect(paint).toHaveAccessibleDescription(
    "Lifts water and pigment out of a wet wash"
  )
  await expect(slider(editor, "Water")).toHaveCount(0)
  await expect(slider(editor, "Water taken")).toBeVisible()
  await choose("Wet")
  await expect(slider(editor, "Pickup")).toHaveAttribute("aria-valuenow", "0.8")

  // Dry is where it is let go.
  await choose("Fluid")
  await choose("Dry")
  await expect(editor.getByTestId("brush-standing")).toHaveText("Built-in")
  await choose("Wet")
  await expect(slider(editor, "Pickup")).toHaveAttribute("aria-valuenow", "0.5")

  // The arrow keys move and choose, as in any set of tabs.
  await paintChoice(editor, "Wet").focus()
  await page.keyboard.down("ArrowRight")
  await expect(paintChoice(editor, "Fluid")).toBeFocused()
  await expect(paintChoice(editor, "Fluid")).toBeChecked()
  await page.keyboard.up("ArrowRight")
})

test("a tab that outgrows the sheet scrolls under a fade, and nothing around it moves", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openStudio(page)
  await pick(page, "Watercolour wash")
  const editor = await openTab(page, "Rendering")
  const fade = editor
    .getByRole("tabpanel", { name: "Rendering" })
    .getByTestId("more-below")
  const last = slider(editor, "Flow")
  const around = () =>
    Promise.all(
      [
        editor.getByTestId("brush-preview"),
        editor.getByRole("tablist"),
        editor.getByRole("button", { name: "Save as new" }),
      ].map((each) => each.boundingBox())
    )
  const before = await around()
  await expect(fade).toHaveCSS("opacity", "1")
  expect((await fade.boundingBox())!.height).toBe(32)
  await expect(last).not.toBeInViewport()

  // Reached by key, it is brought clear of the fade; and that is the end.
  await slider(editor, "Opacity").focus()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: 1 })
  await editor
    .getByRole("tabpanel", { name: "Rendering" })
    .locator(".scroll-slim")
    .evaluate((body) => body.scrollTo(0, body.scrollHeight))
  await expect(fade).toHaveCSS("opacity", "0")
  expect(await around()).toEqual(before)

  // A tab the sheet has room for has nothing below.
  await editor.getByRole("tab", { name: "Colour" }).click()
  await expect(
    editor.getByRole("tabpanel", { name: "Colour" }).getByTestId("more-below")
  ).toHaveCSS("opacity", "0")
})

test("the line under a jitter slider says what varies it, and takes the button's place", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openTab(page, "Colour")
  const places = () =>
    Promise.all(
      ["Saturation jitter", "Lightness jitter"].map((name) =>
        slider(editor, name).boundingBox()
      )
    )
  const before = await places()
  const vary = editor.getByRole("button", { name: "Vary hue per dab" })
  await vary.focus()
  await page.keyboard.press("Enter")
  await expect(vary).toHaveCount(0)
  await expect(editor.getByText("Random → Hue under Dynamics")).toBeVisible()
  // The button it was pressed on is gone, so the slider it was for has it.
  await expect(slider(editor, "Hue jitter")).toBeFocused()
  expect(await places()).toEqual(before)
  await expect(
    editor.getByRole("button", { name: "Vary saturation per dab" })
  ).toBeVisible()

  // Every input that is mapped onto it is named.
  await editor.getByRole("tab", { name: "Dynamics" }).click()
  await editor.getByRole("button", { name: "Add mapping" }).click()
  const last = editor.locator("[data-testid^=mapping-]").last()
  await last.getByRole("combobox", { name: /parameter$/ }).click()
  await page.getByRole("option", { name: "Hue", exact: true }).click()
  const input = await last
    .getByRole("combobox", { name: /input$/ })
    .textContent()
  await editor.getByRole("tab", { name: "Colour" }).click()
  await expect(
    editor.getByText(`Random, ${input} → Hue under Dynamics`)
  ).toBeVisible()
  expect(await places()).toEqual(before)
})

for (const [tab, label, file] of [
  ["Shape", "Tip", "soft-pastel.png"],
  ["Grain", "Paper", "cold-press.png"],
] as const)
  test(`${label.toLowerCase()}: a file being read says so, and takes no other choice until it lands`, async ({
    page,
  }) => {
    const read = await holdPictures(page)
    await openStudio(page)
    const editor = await openTab(page, tab)
    const select = editor.getByRole("combobox", { name: label })
    const had = await select.textContent()
    const preview = editor.getByTestId("brush-preview")
    const stroke = await preview.screenshot()

    await editor
      .getByLabel(`Import a ${label.toLowerCase()} texture`)
      .setInputFiles(picture(file))
    await expect(select).toHaveText(`Reading ${file}…`)
    await expect(select).toHaveAttribute("aria-disabled", "true")
    await expect(select).toHaveAttribute("aria-busy", "true")
    // Neither the list nor a letter typed on it chooses anything.
    await select.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("r")
    await expect(page.getByRole("listbox")).toHaveCount(0)
    await expect(select).toHaveText(`Reading ${file}…`)
    // The brush is the one it was meanwhile, and so is its stroke.
    await expect(editor.getByTestId("brush-standing")).toHaveText("Built-in")
    expect(await preview.screenshot()).toEqual(stroke)

    await read()
    await expect(select).not.toHaveText(/Reading/)
    await expect(select).not.toHaveText(had!)
    await expect(select).not.toHaveAttribute("aria-disabled")
    await expect(editor.getByTestId("brush-standing")).toHaveText(
      "Built-in · Edited"
    )
    await select.click()
    await expect(page.getByRole("listbox")).toBeVisible()
  })

test("the editor opens on a brush whose tip is still on its way, and draws its stroke once it is there", async ({
  page,
}) => {
  const settle = await holdTextures(page)
  await openStudio(page)
  await pick(page, "Oil flat")
  const editor = await openTab(page, "Shape")
  const tip = editor.getByRole("combobox", { name: "Tip" })
  const stroke = editor.getByTestId("brush-preview")
  const placeholder = editor.getByTestId("brush-placeholder")
  await expect(editor.getByRole("heading")).toHaveText("Oil flat")
  await expect(tip).toHaveText("Oil bristle")
  await expect(tip).toHaveAttribute("aria-busy", "true")
  await expect(placeholder).toHaveCSS("opacity", "1")
  await expect(stroke).toHaveCSS("opacity", "0")

  settle("arrive")
  await expect(tip).not.toHaveAttribute("aria-busy")
  await expect(tip).toHaveText("Oil bristle")
  await expect(stroke).toHaveCSS("opacity", "1")
  await expect(placeholder).toHaveCSS("opacity", "0")
  await expect(editor.getByTestId("brush-standing")).toHaveText("Built-in")
})

test("a brush whose tip never comes leaves the one before in the hand", async ({
  page,
}) => {
  const settle = await holdTextures(page)
  await openStudio(page)
  const before = await currentBrush(page).getAttribute("aria-label")
  await pick(page, "Oil flat")
  const editor = await openTab(page, "Shape")
  await expect(editor.getByRole("heading")).toHaveText("Oil flat")

  settle("fail")
  await expect(page.getByText("That brush could not be loaded.")).toBeVisible()
  await expect(currentBrush(page)).toHaveAttribute("aria-label", before!)
  await expect(editor.getByRole("heading")).toHaveText(
    before!.replace("Choose brush: ", "")
  )
  await expect(editor.getByTestId("brush-standing")).toHaveText("Built-in")
})

test("a shipped tip that never comes is said on the Tip select, which keeps the one it had", async ({
  page,
}) => {
  const settle = await holdTextures(page)
  await openStudio(page)
  const editor = await openTab(page, "Shape")
  const tip = editor.getByRole("combobox", { name: "Tip" })
  const had = await tip.textContent()
  await tip.click()
  await page.getByRole("option", { name: "Oil bristle" }).click()
  await expect(tip).toHaveText("Oil bristle")
  await expect(tip).toHaveAttribute("aria-busy", "true")

  settle("fail")
  await expect(editor.getByRole("alert")).toHaveText(
    "Tip · That texture could not be loaded."
  )
  await expect(tip).toHaveText(had!)
  await expect(tip).toHaveAttribute("aria-invalid", "true")
})

test("the sheet's icon buttons are named on keyboard focus, and rings are not cut off", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openTab(page, "Dynamics")
  const remove = editor.getByRole("button", { name: /^Remove mapping/ }).first()
  // By key: a click's focus names nothing.
  await editor
    .getByRole("combobox", { name: /parameter$/ })
    .first()
    .focus()
  await page.keyboard.press("Tab")
  await expect(remove).toBeFocused()
  await expect(page.getByRole("tooltip")).toHaveText("Remove mapping")

  // The ring is 4 out from a control, which the scrolling body leaves room for.
  await editor.getByRole("tab", { name: "Shape" }).click()
  const tip = (await editor
    .getByRole("combobox", { name: "Tip" })
    .boundingBox())!
  const body = (await editor
    .getByRole("tabpanel", { name: "Shape" })
    .locator(".scroll-slim")
    .boundingBox())!
  expect(tip.x - body.x).toBeGreaterThanOrEqual(4)
  expect(body.x + body.width - (tip.x + tip.width)).toBeGreaterThanOrEqual(4)
})
