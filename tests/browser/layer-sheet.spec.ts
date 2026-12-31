import {
  expect,
  type Locator,
  type Page,
  test as unpinned,
} from "@playwright/test"
import { PNG } from "pngjs"

import { hideLayers, openLayerMenu, showLayers, test } from "./studio-test"

/**
 * The layer sheet (app redesign code 26): what opens and closes it, what its
 * rows say and do, and that everything done from it can be undone.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })
unpinned.use({ viewport: VIEW })

const sheet = (page: Page) => page.getByRole("region", { name: "Layers" })
/** By its test id alone: an open menu takes the rest from the reader's tree. */
const row = (page: Page, name: string) => page.getByTestId(`layer-row-${name}`)
const rows = (page: Page) =>
  sheet(page)
    .locator("[data-layer-row]")
    .evaluateAll((all) =>
      all.map((one) => one.getAttribute("data-testid")!.slice(10))
    )

async function ready(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

/** The studio with the sheet open, and as many paint layers as asked for. */
async function openSheet(page: Page, layers = 1) {
  await ready(page)
  await showLayers(page)
  for (let layer = 2; layer <= layers; layer++) {
    await sheet(page).getByRole("button", { name: "Add layer" }).click()
    await expect(row(page, `Layer ${layer}`)).toBeVisible()
  }
  await settled(page)
}

/** Once no row is on its way to its place, to be found where it lies. */
const settled = (page: Page) =>
  page
    .getByTestId("layer-list")
    .evaluate((list) =>
      Promise.allSettled(
        list.getAnimations({ subtree: true }).map((each) => each.finished)
      )
    )

async function stroke(page: Page, y = 300) {
  await page.mouse.move(300, y)
  await page.mouse.down()
  await page.mouse.move(600, y, { steps: 10 })
  await page.mouse.up()
}

/** Takes hold of a row by its name, and moves to a height in another. */
async function pull(page: Page, from: Locator, to: Locator, share: number) {
  await settled(page)
  const start = (await from.boundingBox())!
  const end = (await to.boundingBox())!
  await page.mouse.move(start.x + 150, start.y + 26)
  await page.mouse.down()
  await page.mouse.move(end.x + 150, end.y + end.height * share, { steps: 6 })
}

const choose = (page: Page, name: string) =>
  page.getByRole("menuitem", { name, exact: true }).click()

/** Places a picture with one corner a different colour from the rest. */
async function placePhoto(page: Page) {
  const png = new PNG({ width: 200, height: 100 })
  for (let at = 0; at < png.width * png.height; at++) {
    const corner = at % png.width < 60 && at < 40 * png.width
    png.data.set(corner ? [230, 80, 40, 255] : [60, 160, 110, 255], at * 4)
  }
  await sheet(page)
    .locator('input[type="file"]')
    .setInputFiles({
      name: "Reference.png",
      mimeType: "image/png",
      buffer: PNG.sync.write(png),
    })
  await expect(row(page, "Reference")).toBeVisible()
}

test("the sheet takes the thumbnails' place, 28 px in, over the controls beside it", async ({
  page,
}) => {
  await ready(page)
  const undo = page.getByRole("button", { name: "Undo" })
  await expect(undo).toBeVisible()
  await showLayers(page)
  await expect
    .poll(() => page.getByTestId("edge-right").locator("aside").boundingBox())
    .toEqual({ x: 1092, y: 28, width: 320, height: 844 })
  await expect(page.getByRole("button", { name: "Show layers" })).toHaveCount(0)
  await expect(undo).toBeHidden()
  await hideLayers(page)
  await expect(page.getByRole("button", { name: "Show layers" })).toBeVisible()
  await expect(undo).toBeVisible()
})

unpinned(
  "unpinned, the sheet closes when the pointer is back on the canvas; pinned, it stays",
  async ({ page }) => {
    await ready(page)
    const reveal = () => page.mouse.move(VIEW.width - 8, 200)
    await reveal()
    await showLayers(page)
    // Anywhere on it is still by the edge.
    await page.mouse.move(1110, 500)
    await page.waitForTimeout(600)
    await expect(sheet(page)).toBeVisible()
    await page.mouse.move(700, 450, { steps: 4 })
    await expect(sheet(page)).toBeHidden()

    // It has closed, not only gone out of sight.
    await reveal()
    await showLayers(page)
    await sheet(page)
      .getByRole("button", { name: "Pin tools on the right edge" })
      .click()
    await page.mouse.move(700, 450, { steps: 4 })
    await page.waitForTimeout(600)
    await expect(sheet(page)).toBeVisible()
    await stroke(page)
    await expect(sheet(page)).toBeVisible()
  }
)

test("a row says what is on its layer, and shows its lock when it is pointed at", async ({
  page,
}) => {
  await openSheet(page, 2)
  await expect(row(page, "Layer 2")).toContainText("Normal · 100%")
  await page.mouse.move(600, 500)
  const lock = row(page, "Layer 1").getByRole("button", { name: /^Lock / })
  const at = await lock.boundingBox()
  await expect(lock).toHaveCSS("opacity", "0")
  await row(page, "Layer 1").hover()
  await expect(lock).toHaveCSS("opacity", "1")
  await lock.click()
  await page.mouse.move(600, 500)
  const unlock = row(page, "Layer 1").getByRole("button", { name: /^Unlock / })
  await expect(unlock).toHaveCSS("opacity", "1")
  expect(await unlock.boundingBox()).toEqual(at)

  await sheet(page).getByRole("button", { name: "Add vector layer" }).click()
  await expect(row(page, "Vector 3")).toContainText("Vector · Normal · 100%")
  await placePhoto(page)
  await expect(row(page, "Reference")).toContainText("Photo · Normal · 100%")
})

test("a group opens and closes by its caret, and a clipped layer shows an arrow", async ({
  page,
}) => {
  await openSheet(page, 2)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(3)
  const [group] = await rows(page)
  await expect(row(page, group)).toContainText("Group · 1 layer")
  const outer = (await sheet(page)
    .getByTestId("thumbnail-Layer 1")
    .boundingBox())!
  const inner = (await sheet(page)
    .getByTestId("thumbnail-Layer 2")
    .boundingBox())!
  expect(inner.x - outer.x).toBe(16)

  const caret = row(page, group).getByRole("button", { name: `Close ${group}` })
  await expect(caret).toHaveAttribute("aria-expanded", "true")
  await caret.click()
  expect(await rows(page)).toEqual([group, "Layer 1"])
  // Closing the sheet does not open it again.
  await hideLayers(page)
  await showLayers(page)
  expect(await rows(page)).toEqual([group, "Layer 1"])
  await row(page, group)
    .getByRole("button", { name: `Open ${group}` })
    .click()
  expect(await rows(page)).toEqual([group, "Layer 2", "Layer 1"])

  const arrow = row(page, "Layer 2").getByRole("img", { name: /^Clipped/ })
  await expect(arrow).toHaveCount(0)
  await openLayerMenu(page, "Layer 2")
  const clip = page.getByRole("menuitemcheckbox", {
    name: "Clip to layer below",
  })
  await clip.click()
  await expect(arrow).toBeVisible()
  await openLayerMenu(page, "Layer 2")
  await expect(clip).toBeChecked()
  await clip.click()
  await expect(arrow).toHaveCount(0)
})

test("a dragged row lifts, a line says where it lands, and undo puts it back", async ({
  page,
}) => {
  await openSheet(page, 3)
  await pull(page, row(page, "Layer 1"), row(page, "Layer 3"), 0.9)
  await expect(page.getByTestId("lifted-layer")).toContainText("Layer 1")
  await expect(row(page, "Layer 1")).toHaveCSS("opacity", "0.35")
  const line = sheet(page).getByTestId("layer-drop-line")
  const under = (await row(page, "Layer 3").boundingBox())!
  const drawn = (await line.boundingBox())!
  expect(drawn.y + drawn.height / 2).toBeCloseTo(under.y + under.height, 0)
  // The row in hand hangs clear of the line.
  expect(
    (await page.getByTestId("lifted-layer").boundingBox())!.y
  ).toBeGreaterThan(drawn.y + drawn.height)
  await page.mouse.up()
  await expect(line).toHaveCount(0)
  await expect.poll(() => rows(page)).toEqual(["Layer 3", "Layer 1", "Layer 2"])
  // A drag is not a press: the layer in hand is the one that was.
  await expect(row(page, "Layer 3")).toHaveAttribute("data-active", "true")
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => rows(page)).toEqual(["Layer 3", "Layer 2", "Layer 1"])

  // Escape lets go of it, and closes nothing.
  await pull(page, row(page, "Layer 1"), row(page, "Layer 3"), 0.1)
  await expect(line).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(line).toHaveCount(0)
  await page.mouse.up()
  expect(await rows(page)).toEqual(["Layer 3", "Layer 2", "Layer 1"])
  await expect(sheet(page)).toBeVisible()
})

test("a row dropped on a group goes inside it, and can be taken out again", async ({
  page,
}) => {
  await openSheet(page, 2)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(3)
  const [group] = await rows(page)
  await pull(page, row(page, "Layer 1"), row(page, group), 0.5)
  await expect(row(page, group)).toContainText("Drop to move inside")
  await expect(sheet(page).getByTestId("layer-drop-line")).toHaveCount(0)
  await page.mouse.up()
  await expect(row(page, group)).toContainText("Group · 2 layers")

  await pull(page, row(page, "Layer 1"), row(page, group), 0.05)
  await page.mouse.up()
  await expect(row(page, group)).toContainText("Group · 1 layer")
  expect((await rows(page))[0]).toBe("Layer 1")
})

test("a finger scrolls the list, and drags a row once it has rested on it", async ({
  page,
}) => {
  await openSheet(page, 3)
  const session = await page.context().newCDPSession(page)
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y === undefined ? [] : [{ x: 1250, y }],
    })
  const from = (await row(page, "Layer 1").boundingBox())!.y + 26
  const to = (await row(page, "Layer 3").boundingBox())!.y + 5
  const lifted = page.getByTestId("lifted-layer")

  // Sent together: waited for one by one, on a busy machine the finger would
  // rest long enough to take the row.
  await Promise.all([
    touch("touchStart", from),
    touch("touchMove", from - 30),
    touch("touchMove", to),
  ])
  await expect(lifted).toHaveCount(0)
  await touch("touchEnd")
  expect(await rows(page)).toEqual(["Layer 3", "Layer 2", "Layer 1"])

  await touch("touchStart", from)
  await page.waitForTimeout(500)
  await touch("touchMove", from - 30)
  await touch("touchMove", to)
  await expect(lifted).toBeVisible()
  await touch("touchEnd")
  await expect.poll(() => rows(page)).toEqual(["Layer 1", "Layer 3", "Layer 2"])
  await expect(page.getByRole("menu")).toHaveCount(0)
})

test("a name is typed over in place: Enter keeps it, Escape does not", async ({
  page,
}) => {
  await openSheet(page)
  const field = sheet(page).getByRole("textbox", { name: "Layer name" })
  await row(page, "Layer 1").getByText("Layer 1").dblclick()
  await expect(field).toBeFocused()
  // What it is of is said beside it still.
  await expect(row(page, "Layer 1")).toContainText("Normal · 100%")
  await page.keyboard.type("Sky")
  await page.keyboard.press("Escape")
  await expect(field).toHaveCount(0)
  await expect(row(page, "Layer 1")).toBeVisible()

  await row(page, "Layer 1").getByText("Layer 1").dblclick()
  await page.keyboard.type("Sky")
  await page.keyboard.press("Enter")
  await expect(row(page, "Sky")).toBeVisible()
  // A name of nothing is no name.
  await row(page, "Sky").getByText("Sky").dblclick()
  await field.fill("  ")
  await page.keyboard.press("Enter")
  await expect(row(page, "Sky")).toBeVisible()
  await page.keyboard.press("ControlOrMeta+z")
  await expect(row(page, "Layer 1")).toBeVisible()
})

test("blend and opacity are the active layer's, and the modes come in groups", async ({
  page,
}) => {
  await openSheet(page, 2)
  await sheet(page).getByRole("combobox", { name: "Blend mode" }).click()
  const list = page.getByRole("listbox")
  await expect(list.getByRole("option")).toHaveCount(18)
  await expect(list.locator("[data-slot=select-separator]")).toHaveCount(5)
  await list.getByRole("option", { name: "Screen" }).click()
  await expect(row(page, "Layer 2")).toContainText("Screen · 100%")
  await expect(row(page, "Layer 1")).toContainText("Normal · 100%")

  await row(page, "Layer 1").click()
  await expect(
    sheet(page).getByRole("combobox", { name: "Blend mode" })
  ).toContainText("Normal")
  const opacity = sheet(page).getByRole("textbox", { name: "Opacity" })
  await opacity.fill("40")
  await opacity.press("Enter")
  await expect(row(page, "Layer 1")).toContainText("Normal · 40%")
  await expect(row(page, "Layer 2")).toContainText("Screen · 100%")
})

test("the buttons under the list say what they do, and the last layer can't go", async ({
  page,
}) => {
  await openSheet(page)
  for (const name of [
    "Add layer",
    "Add vector layer",
    "Group active layer",
    "Place an image",
    "Add mask",
    "Duplicate layer",
  ]) {
    // As a hand moves: a tooltip holds on to a pointer that may be coming to it.
    const button = (await sheet(page)
      .getByRole("button", { name, exact: true })
      .boundingBox())!
    await page.mouse.move(button.x + 20, button.y + 20, { steps: 10 })
    await expect(page.getByRole("tooltip")).toHaveText(new RegExp(`^${name}`))
  }
  const remove = sheet(page).getByRole("button", { name: "Delete layer" })
  await expect(remove).toBeDisabled()
  await sheet(page).getByRole("button", { name: "Duplicate layer" }).click()
  await expect(row(page, "Layer 1 copy")).toBeVisible()
  await expect(remove).toBeEnabled()
})

test("a right-click opens a layer's menu without making it active", async ({
  page,
}) => {
  await openSheet(page, 2)
  await row(page, "Layer 1").click()
  await stroke(page)
  await row(page, "Layer 2").click()

  const menu = await openLayerMenu(page, "Layer 1")
  await expect(menu.getByRole("menuitem")).toHaveText([
    "Duplicate layer",
    "Add mask",
    /^Move, scale or rotate/,
    "Flip horizontally",
    "Flip vertically",
    // Once the stroke is in its thumbnail: until then the layer is empty.
    /^Filters(?!Empty)/,
    "Clear layer",
    "Delete layer",
  ])
  await expect(row(page, "Layer 2")).toHaveAttribute("data-active", "true")
  await menu.getByRole("menuitem", { name: "Filters" }).hover()
  await page.getByRole("menuitem", { name: "Gaussian blur…" }).click()
  await expect(page.getByRole("dialog", { name: /blur/i })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  // The keyboard has a key for it, and gets the row back.
  const select = page.getByRole("button", { name: "Selected Layer 1" })
  await select.focus()
  await page.keyboard.press("Shift+F10")
  await expect(menu).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  await expect(select).toBeFocused()
})

test("the list is one Tab stop: the arrows go between rows, and Tab to a row's lock and eye", async ({
  page,
}) => {
  await openSheet(page, 3)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  const group = sheet(page).locator("[data-layer-row][aria-expanded]")
  const stop = group.locator("[data-row-stop]")
  const caret = group.getByRole("button", { name: /^(Open|Close) / })
  await expect(rows(page)).resolves.toHaveLength(4)
  await page.mouse.move(600, 500)

  // Tab comes to the active layer, though a group and its caret lie above it.
  const press = (key: string) => page.keyboard.press(key)
  const named = (name: string) =>
    sheet(page).getByRole("button", { name, exact: true })
  await named("Collapse layers").focus()
  await press("Tab")
  await expect(named("Selected Layer 3")).toBeFocused()
  await press("ArrowDown")
  await expect(named("Select Layer 2")).toBeFocused()
  await expect(row(page, "Layer 3")).toHaveAttribute("data-active", "true")

  await press("Tab")
  const lock = named("Lock Layer 2")
  await expect(lock).toBeFocused()
  await expect(lock).toHaveCSS("opacity", "1")
  // By name, as the one before it is still fading.
  const tooltip = (name: string) => page.getByRole("tooltip", { name })
  await expect(tooltip("Lock Layer 2")).toBeVisible()
  await press("Tab")
  await expect(named("Hide Layer 2")).toBeFocused()
  await expect(tooltip("Hide Layer 2")).toBeVisible()
  await press("Tab")
  await expect(page.getByRole("combobox", { name: "Blend mode" })).toBeFocused()

  // Back to the row it left. The ends of the list are where it stops.
  await press("Shift+Tab")
  await press("Shift+Tab")
  await press("Shift+Tab")
  await expect(named("Select Layer 2")).toBeFocused()
  await press("ArrowDown")
  await press("ArrowDown")
  await expect(named("Select Layer 1")).toBeFocused()

  await press("Enter")
  await expect(row(page, "Layer 1")).toHaveAttribute("data-active", "true")
  await expect(named("Selected Layer 1")).toBeFocused()

  await press("F2")
  await page.keyboard.type("Paper")
  await press("Enter")
  await expect(named("Selected Paper")).toBeFocused()

  // To its group, which closes and opens.
  await press("ArrowUp")
  await press("ArrowUp")
  await expect(named("Select Layer 3")).toBeFocused()
  await press("ArrowLeft")
  await expect(stop).toBeFocused()
  await press("ArrowLeft")
  await expect(caret).toHaveAttribute("aria-expanded", "false")
  await expect(row(page, "Layer 3")).toHaveCount(0)
  await press("ArrowDown")
  await expect(named("Select Layer 2")).toBeFocused()
  await press("ArrowUp")
  await press("ArrowRight")
  await expect(row(page, "Layer 3")).toBeVisible()
  await expect(stop).toBeFocused()

  // Enter takes the group in hand, and leaves the strokes where they were.
  await press("Enter")
  await expect(group).toHaveAttribute("aria-selected", "true")
  await expect(row(page, "Paper")).toHaveAttribute("data-active", "true")
  await expect(row(page, "Paper")).toContainText("Painting here")
})

test("a row that was clicked leaves the arrows to the canvas, and names no layer in its tooltip", async ({
  page,
}) => {
  await openSheet(page, 2)
  await row(page, "Layer 2").click()
  await page.keyboard.press("ArrowDown")
  await expect(
    page.getByRole("button", { name: "Select Layer 1" })
  ).not.toBeFocused()
  const lock = (await page
    .getByRole("button", { name: "Lock Layer 2" })
    .boundingBox())!
  await page.mouse.move(lock.x + 14, lock.y + 14, { steps: 10 })
  await expect(page.getByRole("tooltip")).toHaveText("Lock layer")
})

test("a closed group opens once a row has been held over its middle", async ({
  page,
}) => {
  await openSheet(page, 2)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  const group = sheet(page).locator("[data-layer-row][aria-expanded]")
  const inside = row(page, "Layer 2")
  await group.getByRole("button", { name: /^Close / }).click()
  await expect(inside).toHaveCount(0)

  // Gone before the time is up, and beside it rather than over its middle.
  await pull(page, row(page, "Layer 1"), group, 0.5)
  await expect(group).toHaveAttribute("data-drop-inside", "true")
  await page.waitForTimeout(200)
  const box = (await group.boundingBox())!
  await page.mouse.move(box.x + 150, box.y + 4)
  await page.waitForTimeout(800)
  await expect(inside).toHaveCount(0)

  await page.mouse.move(box.x + 150, box.y + 26)
  await expect(inside).toBeVisible()
  await expect(group).toHaveAttribute("data-drop-inside", "true")
  await page.mouse.up()
  await expect(row(page, "Layer 1")).toHaveAttribute("aria-level", "2")
  // At the top of the group.
  expect((await rows(page)).slice(1)).toEqual(["Layer 1", "Layer 2"])
})

test("a menu dims what a layer can't take, and says why it can't be filtered", async ({
  page,
}) => {
  await openSheet(page)
  const filters = page.getByRole("menuitem", { name: /^Filters/ })
  await openLayerMenu(page, "Layer 1")
  await expect(filters).toHaveText("FiltersEmpty")
  await expect(
    page.getByRole("menuitem", { name: "Delete layer" })
  ).toBeDisabled()
  await filters.hover()
  await expect(page.getByRole("tooltip")).toHaveText(
    /Nothing on Layer 1 yet\s*paint first/
  )
  await page.keyboard.press("Escape")

  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(2)
  const [group] = await rows(page)
  await openLayerMenu(page, group)
  await expect(filters).toHaveText("FiltersGroup")
  for (const name of [/^Move, scale/, "Flip horizontally", "Clear layer"])
    await expect(page.getByRole("menuitem", { name })).toBeDisabled()
  await choose(page, "Duplicate group")
  await expect(row(page, `${group} copy`)).toBeVisible()
})

test("deleting a layer, a group and clearing all ask first, and all undo", async ({
  page,
}) => {
  await openSheet(page, 2)
  await stroke(page)
  const asked = page.getByRole("alertdialog")
  const picture = sheet(page).getByTestId("thumbnail-Layer 2")
  await expect(picture).toHaveAttribute("data-state", "shown")

  await openLayerMenu(page, "Layer 2")
  await choose(page, "Clear layer")
  await expect(asked).toContainText("Clear Layer 2?")
  await expect(asked).toContainText("You can undo it afterwards.")
  await asked.getByRole("button", { name: "Clear" }).click()
  await expect(picture).toHaveAttribute("data-state", "empty")
  await page.keyboard.press("ControlOrMeta+z")
  await expect(picture).toHaveAttribute("data-state", "shown")

  await openLayerMenu(page, "Layer 2")
  await choose(page, "Delete layer")
  await expect(asked).toContainText("Delete Layer 2?")
  await expect(asked).toContainText("You can undo it afterwards.")
  await page.keyboard.press("Escape")
  await expect(asked).toHaveCount(0)
  expect(await rows(page)).toEqual(["Layer 2", "Layer 1"])
  await openLayerMenu(page, "Layer 2")
  await choose(page, "Delete layer")
  await asked.getByRole("button", { name: "Delete" }).click()
  await expect.poll(() => rows(page)).toEqual(["Layer 1"])
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => rows(page)).toEqual(["Layer 2", "Layer 1"])
  await expect(picture).toHaveAttribute("data-state", "shown")

  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(3)
  const [group] = await rows(page)
  await openLayerMenu(page, group)
  await choose(page, "Delete group")
  await expect(asked).toContainText(`Delete ${group}?`)
  await expect(asked).toContainText(
    "This group and the 1 layer in it will be deleted. You can undo it afterwards."
  )
  await asked.getByRole("button", { name: "Delete" }).click()
  await expect.poll(() => rows(page)).toEqual(["Layer 1"])
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => rows(page)).toEqual([group, "Layer 2", "Layer 1"])
})

test("a group's mask is painted from its own thumbnail", async ({ page }) => {
  await openSheet(page)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(2)
  const [group] = await rows(page)
  await openLayerMenu(page, group)
  await choose(page, "Add mask")
  const mask = sheet(page).getByTestId(`thumbnail-${group} mask`)
  await mask.click()
  await expect(row(page, group)).toContainText("Painting mask")
  await expect(row(page, group)).toHaveAttribute("aria-selected", "true")
  await expect(row(page, "Layer 1")).not.toContainText("Painting")
  await sheet(page).getByRole("button", { name: "Paint the layer" }).click()
  await expect(row(page, group)).toContainText("Group · 1 layer")
})

/** A group of one layer over another, and the group's name. */
async function groupedSheet(page: Page) {
  await openSheet(page, 2)
  await sheet(page).getByRole("button", { name: "Group active layer" }).click()
  await expect.poll(() => rows(page)).toHaveLength(3)
  return (await rows(page))[0]
}

const blendField = (page: Page) =>
  sheet(page).getByRole("combobox", { name: "Blend mode" })
const opacityField = (page: Page) =>
  sheet(page).getByRole("textbox", { name: "Opacity" })
const footer = (page: Page, name: string) =>
  sheet(page).getByRole("button", { name, exact: true })

async function setOpacity(page: Page, percent: string) {
  await opacityField(page).fill(percent)
  await opacityField(page).press("Enter")
}

test("a group in hand takes the blend and opacity, and the strokes stay on the layer", async ({
  page,
}) => {
  const group = await groupedSheet(page)
  const picture = sheet(page).getByTestId("thumbnail-Layer 2")
  await expect(row(page, group)).toContainText("Group · 1 layer")

  await row(page, group).click()
  await expect(row(page, group)).toHaveAttribute("aria-selected", "true")
  await expect(row(page, "Layer 2")).toHaveAttribute("aria-selected", "false")
  await expect(row(page, "Layer 2")).toHaveAttribute("data-active", "true")
  await expect(row(page, "Layer 2")).toContainText("Painting here")
  await expect(picture).toHaveAttribute("data-here", "true")

  await blendField(page).click()
  await page.getByRole("option", { name: "Multiply" }).click()
  await expect(row(page, group)).toContainText("Multiply · 100%")
  await setOpacity(page, "80")
  await expect(row(page, group)).toContainText("Multiply · 80%")
  await expect(row(page, "Layer 1")).toContainText("Normal · 100%")

  await expect(picture).toHaveAttribute("data-state", "empty")
  await stroke(page)
  await expect(picture).toHaveAttribute("data-state", "shown")
  await expect(row(page, group)).toHaveAttribute("aria-selected", "true")

  // A click on a layer takes it in hand, the one painted on as any other.
  await row(page, "Layer 2").click()
  await expect(row(page, group)).toHaveAttribute("aria-selected", "false")
  await expect(row(page, "Layer 2")).toContainText("Normal · 100%")
  await expect(picture).not.toHaveAttribute("data-here")
  await expect(blendField(page)).toContainText("Normal")
  await expect(row(page, group)).toContainText("Multiply · 80%")

  // So does whatever else moves the strokes to another layer.
  await row(page, group).click()
  await expect(blendField(page)).toContainText("Multiply")
  await footer(page, "Add layer").click()
  await expect(row(page, "Layer 3")).toHaveAttribute("aria-selected", "true")
  await expect(row(page, group)).toHaveAttribute("aria-selected", "false")
})

test("with a group in hand, the mask, copy and bin under the list are the group's", async ({
  page,
}) => {
  const group = await groupedSheet(page)
  await row(page, group).click()

  await footer(page, "Add mask").click()
  const mask = sheet(page).getByTestId(`thumbnail-${group} mask`)
  await expect(mask).toBeVisible()
  await footer(page, "Add mask").click()
  await expect(row(page, group)).toContainText("Painting mask")
  await footer(page, "Paint the layer").click()
  await expect(row(page, "Layer 2")).toHaveAttribute("aria-selected", "true")

  await row(page, group).click()
  await footer(page, "Delete group").click()
  const asked = page.getByRole("alertdialog")
  await expect(asked).toContainText(`Delete ${group}?`)
  await asked.getByRole("button", { name: "Delete" }).click()
  await expect.poll(() => rows(page)).toEqual(["Layer 1"])
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => rows(page)).toHaveLength(3)

  await row(page, group).click()
  await footer(page, "Duplicate group").click()
  await expect(row(page, `${group} copy`)).toBeVisible()
})

test("a mask is turned off, on again and removed from its row's menu", async ({
  page,
}) => {
  await openSheet(page)
  await footer(page, "Add mask").click()
  const mask = sheet(page).getByTestId("thumbnail-Layer 1 mask")
  await expect(mask).toBeVisible()

  const menu = await openLayerMenu(page, "Layer 1")
  const item = (name: string | RegExp) => menu.getByRole("menuitem", { name })
  await expect(menu.getByRole("menuitem")).toHaveText([
    "Duplicate layer",
    "Paint mask",
    "Disable mask",
    "Remove mask",
    /^Move, scale or rotate/,
    "Flip horizontally",
    "Flip vertically",
    /^Filters/,
    "Clear layer",
    "Delete layer",
  ])
  await item("Paint mask").click()
  await expect(row(page, "Layer 1")).toContainText("Painting mask")

  // Off, the pen is back on the layer and the mask can't be painted.
  await openLayerMenu(page, "Layer 1")
  await item("Disable mask").click()
  await expect(mask).toHaveAttribute("data-state", "off")
  await expect(row(page, "Layer 1")).toContainText("Normal · 100%")
  await openLayerMenu(page, "Layer 1")
  await expect(item(/^Paint mask/)).toBeDisabled()
  await expect(item(/^Paint mask/)).toHaveText("Paint maskMask is off")
  await page.keyboard.press("Escape")
  await mask.click()
  await expect(row(page, "Layer 1")).toContainText("Normal · 100%")

  // One step each way.
  await page.keyboard.press("ControlOrMeta+z")
  await expect(mask).not.toHaveAttribute("data-state", "off")
  await page.keyboard.press("ControlOrMeta+Shift+z")
  await expect(mask).toHaveAttribute("data-state", "off")
  await openLayerMenu(page, "Layer 1")
  await item("Enable mask").click()
  await expect(mask).not.toHaveAttribute("data-state", "off")

  // The button under the list turns a mask back on, too.
  await openLayerMenu(page, "Layer 1")
  await item("Disable mask").click()
  await footer(page, "Enable mask").click()
  await expect(mask).not.toHaveAttribute("data-state", "off")

  await openLayerMenu(page, "Layer 1")
  await item("Remove mask").click()
  await expect(mask).toHaveCount(0)
  await page.keyboard.press("ControlOrMeta+z")
  await expect(mask).toBeVisible()
})

test.describe("under a finger", () => {
  test.use({ hasTouch: true })

  test('"Painting mask" is whole beside two pictures in a group', async ({
    page,
  }) => {
    await groupedSheet(page)
    await footer(page, "Add mask").click()
    await expect(
      sheet(page).getByTestId("thumbnail-Layer 2 mask")
    ).toBeVisible()
    await footer(page, "Add mask").click()
    expect(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches)
    ).toBe(true)
    const said = row(page, "Layer 2").getByText("Painting mask")
    await expect(said).toBeVisible()
    const room = await said.evaluate((line) => {
      const range = document.createRange()
      range.selectNodeContents(line)
      const padding = parseFloat(getComputedStyle(line).paddingRight)
      return line.clientWidth - padding - range.getBoundingClientRect().width
    })
    expect(room).toBeGreaterThanOrEqual(0)
  })
})

test("a placed photo flips and moves from its menu, and undoes", async ({
  page,
}) => {
  await openSheet(page)
  await placePhoto(page)
  /** Whether the odd corner is on the left of the picture. */
  const cornerLeft = async () => {
    const shot = PNG.sync.read(await page.screenshot())
    const red = (x: number) => shot.data[(412 * shot.width + x) * 4] > 180
    return red(630) && !red(810)
  }
  await page.mouse.move(400, 700)
  await expect.poll(cornerLeft).toBe(true)
  await openLayerMenu(page, "Reference")
  await choose(page, "Flip horizontally")
  await page.mouse.move(400, 700)
  await expect.poll(cornerLeft).toBe(false)
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(cornerLeft).toBe(true)

  // The box it is moved by, from the key as from the menu.
  const box = page.getByTestId("image-transform")
  await page.keyboard.press("ControlOrMeta+t")
  await expect(box).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(box).toBeHidden()
})
