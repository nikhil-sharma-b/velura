import { expect, hideLayers, showLayers, test } from "./studio-test"
import type { Page } from "@playwright/test"
import { PNG } from "pngjs"

test("anonymous work offers preservation before account navigation", async ({
  page,
}) => {
  await page.goto("/")
  // The opening painting has the same link, which this one then replaces.
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const link = page.getByRole("link", { name: "Documents" })
  await expect(link).toHaveAttribute("href", "/signin")
  await link.hover()
  await expect(page.getByRole("tooltip")).toContainText(
    "Sign in to keep this painting"
  )
})

test("leaving prompts when durable browser storage is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "storage", { value: undefined })
  })
  await page.goto("/")
  const prompt = page.waitForEvent("dialog")
  const navigation = page.getByRole("link", { name: "Documents" }).click()
  const dialog = await prompt
  expect(dialog.type()).toBe("beforeunload")
  await dialog.dismiss()
  await navigation
  await expect(page).toHaveURL("/")
})

test("canvas fills the viewport and follows window and density changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 })
  await page.goto("/")
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  await expect(canvas).toHaveAttribute("width", "900")
  expect(await canvas.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 900,
    height: 600,
  })
  await page.setViewportSize({ width: 640, height: 480 })
  await expect(canvas).toHaveAttribute("width", "640")
  await expect(canvas).toHaveAttribute("height", "480")
  const session = await page.context().newCDPSession(page)
  await session.send("Emulation.setDeviceMetricsOverride", {
    width: 640,
    height: 480,
    deviceScaleFactor: 2,
    mobile: false,
  })
  await expect(canvas).toHaveAttribute("width", "1280")
  await expect(canvas).toHaveAttribute("height", "960")
  expect(await canvas.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 640,
    height: 480,
  })
})

test("the layer sheet manages the stack and explains locked painting", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)

  const layers = page.getByRole("region", { name: "Layers" })
  await expect(layers.getByText("Layer 1")).toBeVisible()
  await layers.getByRole("button", { name: "Add layer" }).click()
  await expect(layers.getByText("Layer 2")).toBeVisible()

  await layers.getByText("Layer 2").dblclick()
  const name = layers.getByRole("textbox", { name: "Layer name" })
  await name.fill("Highlights")
  await name.press("Enter")
  await expect(layers.getByText("Highlights")).toBeVisible()

  await layers.getByRole("button", { name: "Duplicate layer" }).click()
  await expect(layers.getByText("Highlights copy")).toBeVisible()
  await layers.getByRole("button", { name: "Hide Highlights copy" }).click()
  await expect(
    layers.getByRole("button", { name: "Show Highlights copy" })
  ).toBeVisible()

  await layers.getByRole("button", { name: "Lock Highlights copy" }).click()
  await page.getByRole("img", { name: "Drawing canvas" }).click({
    position: { x: 400, y: 300 },
  })
  await expect(
    page.getByText("Highlights copy is locked. Unlock it to paint.")
  ).toBeVisible()

  const opacity = layers.getByRole("slider", { name: "Opacity" })
  // Each step recomposites the canvas, which CI's software WebGPU does
  // slowly enough to starve the page of frames; page steps are 10% apiece.
  await opacity.press("End")
  for (let step = 0; step < 4; step++) await opacity.press("PageDown")
  for (let step = 0; step < 5; step++) await opacity.press("ArrowLeft")
  await expect(layers.getByText("Normal · 55%")).toBeVisible()
  await layers.getByRole("combobox", { name: "Blend mode" }).click()
  await page.getByRole("option", { name: "Multiply" }).click()
  await expect(layers.getByText("Multiply · 55%")).toBeVisible()

  const copy = layers.getByTestId("layer-row-Highlights copy")
  const original = layers.getByTestId("layer-row-Highlights")
  await copy.dragTo(original, { targetPosition: { x: 80, y: 40 } })
  await expect(layers.locator("[data-layer-row]").first()).toHaveAttribute(
    "data-testid",
    "layer-row-Highlights"
  )

  // Deleting asks first; cancelling leaves the layer where it was.
  const remove = layers.getByRole("button", { name: "Delete layer" })
  await remove.click()
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(layers.getByText("Highlights copy")).toHaveCount(1)
  await remove.click()
  await expect(
    page.getByRole("alertdialog", { name: "Delete Highlights copy?" })
  ).toBeVisible()
  await page.getByRole("button", { name: "Delete", exact: true }).click()
  await expect(layers.getByText("Highlights copy")).toHaveCount(0)

  // The collapse control lives in the sheet's header, and focus follows the
  // swap between it and the button that opens the sheet so the keyboard is never dropped.
  await layers.getByRole("button", { name: "Collapse layers" }).click()
  await expect(layers).toBeHidden()
  const expand = page.getByRole("button", { name: "Show layers" })
  await expect(expand).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(layers).toBeVisible()
  await expect(
    layers.getByRole("button", { name: "Collapse layers" })
  ).toBeFocused()
})

test("the left edge switches between brush and eraser", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const brush = page.getByRole("button", { name: "Brush tool", exact: true })
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  await expect(brush).toHaveAttribute("aria-pressed", "true")
  await eraser.click()
  await expect(eraser).toHaveAttribute("aria-pressed", "true")
  await expect(brush).toHaveAttribute("aria-pressed", "false")
  await brush.click()
  await expect(brush).toHaveAttribute("aria-pressed", "true")
})

test("the layer sheet groups layers and manages a reversible mask", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add layer" }).click()
  await layers.getByRole("button", { name: "Group active layer" }).click()
  await expect(layers.getByText("Group · 1 layer")).toBeVisible()
  await expect(layers.getByText("Layer 2")).toBeVisible()

  // Adding a mask is not painting it; asking again is.
  await layers.getByRole("button", { name: "Add mask" }).click()
  const mask = layers.getByTestId("thumbnail-Layer 2 mask")
  await expect(mask).toHaveAttribute("data-state", "shown")
  await expect(layers.getByText("Painting the mask")).toHaveCount(0)
  await layers.getByRole("button", { name: "Add mask" }).click()
  await expect(layers.getByText("Painting the mask")).toBeVisible()
  await layers.getByRole("button", { name: "Paint the layer" }).click()
  await expect(layers.getByText("Painting the mask")).toHaveCount(0)

  // Its picture beside the layer's is the other way on to it.
  await mask.click()
  await expect(layers.getByText("Painting the mask")).toBeVisible()
  await layers.getByTestId("thumbnail-Layer 2").click()
  await expect(layers.getByText("Painting the mask")).toHaveCount(0)

  const palette = async (command: string) => {
    await page.keyboard.press("ControlOrMeta+k")
    await page.getByRole("combobox", { name: "Search commands" }).fill(command)
    await page.keyboard.press("Enter")
  }
  await palette("Enable or disable mask")
  await expect(mask).toHaveAttribute("data-state", "hidden")
  await palette("Remove mask")
  await expect(mask).toHaveCount(0)
})

const unsupported = (page: Page) =>
  page.getByRole("heading", {
    name: "This browser can't run Velura's brushes.",
  })

test("missing WebGPU explains browser requirements and offers the link", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined })
  )
  await page.goto("/")
  await expect(unsupported(page)).toBeVisible()
  const main = page.getByRole("main")
  await expect(main).toContainText("WebGPU")
  await expect(main).toContainText("Chrome or Edge 113 and later")
  await expect(main).toContainText("Safari 26 and later")
  await expect(main).toContainText("Firefox 141 and later")

  const copy = page.getByRole("button", { name: "Copy link" })
  const before = (await copy.boundingBox())!
  await copy.click()
  const copied = page.getByRole("button", { name: "Link copied" })
  await expect(copied).toBeVisible()
  expect((await copied.boundingBox())!.width).toBe(before.width)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url()
  )
  await expect(copy).toBeVisible({ timeout: 4_000 })
})

test("device request failure is explained separately and can be retried", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const requestDevice = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = function (descriptor) {
      if (sessionStorage.getItem("retry"))
        return requestDevice.call(this, descriptor)
      return Promise.reject(new Error("Test device allocation failure"))
    }
  })
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Couldn't open Untitled." })
  ).toBeVisible()
  await expect(page.getByRole("main")).toContainText(
    "The graphics card did not start. Nothing in it has changed."
  )
  await page.evaluate(() => sessionStorage.setItem("retry", "true"))
  await page.getByRole("button", { name: "Try again" }).click()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
})

test("no compatible adapter shows the unsupported browser page", async ({
  page,
}) => {
  await page.addInitScript(() => {
    GPU.prototype.requestAdapter = async () => null
  })
  await page.goto("/")
  await expect(unsupported(page)).toBeVisible()
})

test("adapter initialization errors show a startup failure", async ({
  page,
}) => {
  await page.addInitScript(() => {
    GPU.prototype.requestAdapter = async () => {
      throw new Error("Adapter request failed")
    }
  })
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Couldn't open Untitled." })
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
})

test("restarting after device loss restores the in-progress session", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const requestDevice = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (descriptor) {
      const device = await requestDevice.call(this, descriptor)
      window.addEventListener("test-device-loss", () => device.destroy(), {
        once: true,
      })
      return device
    }
  })
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add layer" }).click()
  await expect(layers.getByText("Layer 2")).toBeVisible()
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + 440, box.y + 300)
  await page.mouse.down()
  await page.mouse.move(box.x + 500, box.y + 300, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(100)
  const before = PNG.sync.read(await canvas.screenshot())
  await page.evaluate(() => window.dispatchEvent(new Event("test-device-loss")))
  await page.getByRole("button", { name: "Restart canvas" }).click()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready",
    { timeout: 10_000 }
  )
  await expect(layers.getByText("Layer 2")).toBeVisible()
  // The ink where the stroke ran, on white paper.
  const offset = (300 * before.width + 470) * 4
  expect(before.data[offset]).toBeLessThan(240)
  await expect
    .poll(async () => PNG.sync.read(await canvas.screenshot()).data[offset])
    .toBe(before.data[offset])
})

test("undo and redo are reachable by button and by keystroke", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const undo = page.getByRole("button", { name: "Undo" })
  const redo = page.getByRole("button", { name: "Redo" })
  await expect(undo).toBeDisabled()
  await expect(redo).toBeDisabled()
  await showLayers(page)

  const layers = page.getByRole("region", { name: "Layers" })
  await layers.getByRole("button", { name: "Add layer" }).click()
  await expect(layers.getByText("Layer 2")).toBeVisible()
  // The sheet lies over them, and the keys below work all the same.
  await hideLayers(page)
  await expect(undo).toBeEnabled()

  await undo.click()
  await expect(redo).toBeEnabled()
  await showLayers(page)
  await expect(layers.getByText("Layer 2")).toBeHidden()

  // The keystroke reaches the engine wherever the pointer happens to be.
  await page.keyboard.press("ControlOrMeta+Shift+z")
  await expect(layers.getByText("Layer 2")).toBeVisible()
  await page.keyboard.press("ControlOrMeta+z")
  await expect(layers.getByText("Layer 2")).toBeHidden()

  // A layer being renamed keeps its own undo: the canvas must not steal it.
  await layers.getByText("Layer 1").dblclick()
  const name = layers.getByRole("textbox", { name: "Layer name" })
  await name.fill("Underpainting")
  await page.keyboard.press("ControlOrMeta+z")
  await expect(layers.getByText("Layer 1")).toBeHidden()
})

test("the canvas is navigated by keystroke and by the zoom field", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 })
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  const zoom = page.getByLabel("Zoom level")
  await expect(zoom).toHaveValue("96")

  // Unmodified, because the hand reaching for these is not holding the pen.
  await page.keyboard.press("=")
  await expect(zoom).toHaveValue("120")
  await page.keyboard.press("-")
  await expect(zoom).toHaveValue("96")
  await page.keyboard.press("=")
  await expect(zoom).toHaveValue("120")
  // Fitting is the overview; the document is the window's own size, so it
  // comes back a little under a hundred percent with its margin.
  await page.keyboard.press("0")
  await expect(zoom).toHaveValue("96")
  // And shift is the way back to square.
  await page.keyboard.press("Shift+0")
  await expect(zoom).toHaveValue("100")

  // A zoom can also be asked for outright. Committed exactly once: the view
  // only scales by a ratio, so an entry applied twice would overshoot by that
  // ratio again rather than simply repeating itself.
  await zoom.fill("80")
  await zoom.press("Enter")
  await expect(zoom).toHaveValue("80")
  // Arrows step the field: one per cent, ten with shift held.
  await zoom.press("ArrowUp")
  await expect(zoom).toHaveValue("81")
  await zoom.press("Shift+ArrowDown")
  await expect(zoom).toHaveValue("71")
  await zoom.press("ArrowDown")
  await expect(zoom).toHaveValue("70")

  // Past what the view will do is held at the limit, not refused.
  await zoom.fill("9000")
  await zoom.press("Enter")
  await expect(zoom).toHaveValue("6400")
  await zoom.fill("64")
  await zoom.press("Enter")
  await expect(zoom).toHaveValue("64")

  // The arrows nudge the canvas: the document exactly fills the window, so
  // panning has to reveal the backdrop behind it.
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  const square = await canvas.screenshot()
  const looks = (same: boolean) =>
    expect.poll(async () => square.equals(await canvas.screenshot())).toBe(same)
  await page.keyboard.press("ArrowLeft")
  await looks(false)
  await page.keyboard.press("Shift+0")
  await expect(zoom).toHaveValue("100")

  // Rotating and then resetting leaves nothing behind: the view is state, and
  // one action returns all of it.
  await page.keyboard.press("]")
  await page.getByRole("button", { name: "Fit canvas to window" }).click()
  await expect(zoom).not.toHaveValue("100")
  await page.keyboard.press("Shift+0")
  await expect(zoom).toHaveValue("100")
})

test("painting on a placed image says why nothing lands", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const pixel = new PNG({ width: 2, height: 2 })
  pixel.data.fill(255)
  await page
    .getByRole("region", { name: "Layers" })
    .locator('input[type="file"]')
    .setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: PNG.sync.write(pixel),
    })
  await expect(page.getByRole("region", { name: "Layers" })).toContainText(
    "photo"
  )
  await page.getByRole("img", { name: "Drawing canvas" }).click({
    position: { x: 400, y: 300 },
  })
  await expect(page.getByText(/is a placed photo/)).toBeVisible()
  await expect(page.getByText(/is locked/)).toHaveCount(0)
})

test("a right-click on an image layer is not a refused stroke", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  const pixel = new PNG({ width: 2, height: 2 })
  pixel.data.fill(255)
  await page
    .getByRole("region", { name: "Layers" })
    .locator('input[type="file"]')
    .setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: PNG.sync.write(pixel),
    })
  await expect(page.getByRole("region", { name: "Layers" })).toContainText(
    "photo"
  )
  // The right button pans the view; it was never going to paint.
  await page.getByRole("img", { name: "Drawing canvas" }).click({
    button: "right",
    position: { x: 400, y: 300 },
  })
  await expect(page.getByText(/is a placed photo/)).toHaveCount(0)
})
