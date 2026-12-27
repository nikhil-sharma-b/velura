import type { Page } from "@playwright/test"

import { expect, openLayerMenu, showLayers, test } from "./studio-test"
import { PNG } from "pngjs"

/**
 * The three routes an image takes into the artwork: the panel's button, a file
 * dropped on the canvas, and a paste. They differ only in where the file comes
 * from, so what is checked here is that each of them reaches the same place —
 * a new layer, named and selected.
 */

/** A small opaque red PNG, as a file would arrive. */
function redPng(size = 8): Buffer {
  const png = new PNG({ width: size, height: size })
  for (let at = 0; at < png.data.length; at += 4) {
    png.data[at] = 255
    png.data[at + 1] = 0
    png.data[at + 2] = 0
    png.data[at + 3] = 255
  }
  return PNG.sync.write(png)
}

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  return page.getByRole("region", { name: "Layers" })
}

/** A `DataTransfer` in the page, carrying one file. */
async function transferWith(page: Page, name: string, bytes: Buffer) {
  return page.evaluateHandle(
    ([fileName, encoded]) => {
      const binary = atob(encoded)
      const data = new Uint8Array(binary.length)
      for (let at = 0; at < binary.length; at++)
        data[at] = binary.charCodeAt(at)
      const transfer = new DataTransfer()
      transfer.items.add(new File([data], fileName, { type: "image/png" }))
      return transfer
    },
    [name, bytes.toString("base64")] as const
  )
}

test("the panel's button places an image on a layer of its own", async ({
  page,
}) => {
  const layers = await openStudio(page)
  // The button is what the artist uses; the input behind it is what the file
  // arrives through, so the test drives the same pair.
  await expect(
    layers.getByRole("button", { name: "Place an image" })
  ).toBeVisible()
  await layers.locator('input[type="file"]').setInputFiles({
    name: "Reference.png",
    mimeType: "image/png",
    buffer: redPng(),
  })

  // Named after the file, so the panel says which picture this is, and
  // selected, so the next stroke does not land on it by surprise.
  await expect(layers.getByText("Reference")).toBeVisible()
  await expect(
    layers.getByRole("button", { name: "Selected Reference" })
  ).toBeVisible()
  await expect(layers.getByText("Layer 1")).toBeVisible()
})

test("an image dropped on the canvas lands on its own layer", async ({
  page,
}) => {
  const layers = await openStudio(page)
  const transfer = await transferWith(page, "Dropped.png", redPng())
  const main = page.getByRole("main")

  await main.dispatchEvent("dragover", { dataTransfer: transfer })
  await expect(
    page.getByText("Drop to place the image on its own layer")
  ).toBeVisible()

  await main.dispatchEvent("drop", { dataTransfer: transfer })
  await expect(layers.getByText("Dropped")).toBeVisible()
  await expect(
    page.getByText("Drop to place the image on its own layer")
  ).toBeHidden()
})

test("a dropped file that is not an image says so rather than vanishing", async ({
  page,
}) => {
  await openStudio(page)
  const transfer = await page.evaluateHandle(() => {
    const carried = new DataTransfer()
    carried.items.add(new File(["notes"], "notes.txt", { type: "text/plain" }))
    return carried
  })
  await page.getByRole("main").dispatchEvent("drop", { dataTransfer: transfer })
  await expect(page.getByText("That file is not an image.")).toBeVisible()
})

test("a pasted image lands on its own layer", async ({ page }) => {
  const layers = await openStudio(page)
  const transfer = await transferWith(page, "Pasted.png", redPng())
  await page.evaluate((clipboardData) => {
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, cancelable: true })
    )
  }, transfer)
  await expect(layers.getByText("Pasted")).toBeVisible()
})

test("pasting into a field being typed in is left to the field", async ({
  page,
}) => {
  const layers = await openStudio(page)
  await layers.getByText("Layer 1").dblclick()
  const name = layers.getByRole("textbox", { name: "Layer name" })
  const transfer = await transferWith(page, "Ignored.png", redPng())
  await name.evaluate((field, clipboardData) => {
    field.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        cancelable: true,
        bubbles: true,
      })
    )
  }, transfer)
  await expect(layers.getByText("Ignored")).toBeHidden()
})

test("the refusal offers the way through, and the panel offers it too", async ({
  page,
}) => {
  const layers = await openStudio(page)
  await layers.locator('input[type="file"]').setInputFiles({
    name: "Reference.png",
    mimeType: "image/png",
    buffer: redPng(),
  })
  await expect(layers.getByText("Reference")).toBeVisible()

  // Both doors are open before the artist has chosen: the row's menu, and the
  // refusal's, for whoever meets the wall with the pen already down.
  const paintOnIt = page.getByRole("menuitem", { name: /^Paint on it/ })
  await openLayerMenu(page, "Reference")
  await expect(paintOnIt).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(paintOnIt).toHaveCount(0)

  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  await canvas.click({ position: { x: 300, y: 300 } })
  await expect(page.getByText("is a placed photo")).toBeVisible()
  // The mask is named, so the non-destructive answer is not a secret.
  await expect(
    page.getByText("A mask hides parts without changing it.")
  ).toBeVisible()
  await page.getByRole("button", { name: "Paint on it" }).click()

  // Converted: the menu offers to clear it as it would any other, and the pen
  // is never refused on this layer again.
  await openLayerMenu(page, "Reference")
  await expect(
    page.getByRole("menuitem", { name: "Clear layer" })
  ).toBeVisible()
  await expect(paintOnIt).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(page.getByText("is a placed photo")).toBeHidden()
  await canvas.click({ position: { x: 320, y: 320 } })
  await expect(page.getByText("is a placed photo")).toBeHidden()
})

test("the refusal offers a mask first, which takes the pen and leaves the photo a photo", async ({
  page,
}) => {
  const layers = await openStudio(page)
  await layers.locator('input[type="file"]').setInputFiles({
    name: "Reference.png",
    mimeType: "image/png",
    buffer: redPng(),
  })
  const row = page.getByTestId("layer-row-Reference")
  await expect(row).toContainText("Photo · Normal")

  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  await canvas.click({ position: { x: 300, y: 300 } })
  const toast = page.locator("[data-sonner-toast]")
  await expect(toast.getByRole("button")).toHaveText([
    "Add mask",
    "Paint on it",
  ])
  await toast.getByRole("button", { name: "Add mask" }).click()
  await expect(toast).toHaveCount(0)
  await expect(row).toContainText("Painting the mask")
  await expect(page.getByTestId("thumbnail-Reference mask")).toHaveAttribute(
    "data-painting",
    "true"
  )
  await expect(
    layers.getByRole("button", { name: "Paint the layer" })
  ).toHaveAttribute("aria-pressed", "true")

  // The mask takes the stroke, so nothing is refused, and one undo is enough
  // to be rid of each.
  await canvas.click({ position: { x: 320, y: 320 } })
  await expect(toast).toHaveCount(0)
  await page.keyboard.press("ControlOrMeta+z")
  await expect(row).toContainText("Painting the mask")
  await page.keyboard.press("ControlOrMeta+z")
  await expect(row).toContainText("Photo · Normal")
  await expect(page.getByTestId("thumbnail-Reference mask")).toHaveCount(0)
})

test("a placed image can be moved from the panel, and the move cancelled", async ({
  page,
}) => {
  // The way in (06): the row's menu offers it, and the box on the canvas is
  // what the artist then drags.
  const layers = await openStudio(page)
  await layers.locator('input[type="file"]').setInputFiles({
    name: "Reference.png",
    mimeType: "image/png",
    buffer: redPng(64),
  })
  await expect(layers.getByText("Reference")).toBeVisible()

  await openLayerMenu(page, "Reference")
  await page.getByRole("menuitem", { name: "Move, scale or rotate" }).click()
  const box = page.getByTestId("image-transform")
  await expect(box).toBeVisible()
  // The honest readout: at the size it was placed, the picture is at its own
  // resolution and says so when asked.
  await page.getByRole("textbox", { name: "Width" }).hover()
  await expect(page.getByTestId("transform-resolution")).toContainText("%")

  // Nudged with the keyboard, which is how a placement is put exactly where
  // it belongs, then taken back — and taking it back leaves no box behind.
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Escape")
  await expect(box).toBeHidden()
})

test("a placed photo dims the brush and eraser until it is painted on", async ({
  page,
}) => {
  const layers = await openStudio(page)
  const brush = page.getByRole("button", { name: "Brush tool", exact: true })
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  await expect(brush).toHaveCSS("opacity", "1")

  await layers.locator('input[type="file"]').setInputFiles({
    name: "Reference.png",
    mimeType: "image/png",
    buffer: redPng(),
  })
  await expect(
    layers.getByRole("button", { name: "Selected Reference" })
  ).toBeVisible()
  // Neither can mark the photo, so both say so before a stroke is tried.
  await expect(brush).toHaveCSS("opacity", "0.55")
  await expect(eraser).toHaveCSS("opacity", "0.55")

  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("Paint on image")
  await page.keyboard.press("Enter")
  await expect(brush).toHaveCSS("opacity", "1")
  await expect(eraser).toHaveCSS("opacity", "1")
})

test("a locked layer dims every tool but the selection tools", async ({
  page,
}) => {
  await openStudio(page)
  const dim = async (name: string, opacity: string) =>
    expect(page.getByRole("button", { name, exact: true })).toHaveCSS(
      "opacity",
      opacity
    )
  const palette = async (command: string) => {
    await page.keyboard.press("ControlOrMeta+k")
    await page.getByRole("combobox", { name: "Search commands" }).fill(command)
    await page.keyboard.press("Enter")
  }

  await palette("Lock or unlock layer")
  await dim("Brush tool", "0.55")
  await dim("Eraser tool", "0.55")
  await dim("Smudge tool", "0.55")
  await dim("Select", "1")

  await palette("Lock or unlock layer")
  await dim("Brush tool", "1")
  await dim("Eraser tool", "1")

  // The vector tools are there for a vector layer, and dim with it.
  await page.getByRole("button", { name: "Add vector layer" }).click()
  const vector = page.getByRole("group", { name: "Vector tools" })
  await expect(vector).toHaveCSS("opacity", "1")
  await palette("Lock or unlock layer")
  await expect(vector).toHaveCSS("opacity", "0.55")
})
