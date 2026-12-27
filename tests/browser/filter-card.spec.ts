import { expect, type Page, test } from "@playwright/test"
import { PNG } from "pngjs"

/**
 * The card a filter and a feather share (app redesign 09): over the bottom
 * edge, with the painting in view behind it as it will be kept. What the
 * filters do to pixels is filters.spec.ts's.
 */

// Smaller than the default, as the ants of a selection recomposite the whole
// canvas on a timer: see feather-command.spec.ts.
const VIEW = { width: 900, height: 600 }
test.use({ viewport: VIEW })

const card = (page: Page) => page.getByRole("dialog")
const edge = (page: Page, side: string) => page.getByTestId(`edge-${side}`)
const slider = (page: Page, name: string) =>
  card(page).getByRole("slider", { name })
const button = (page: Page, name: string) =>
  card(page).getByRole("button", { name })
const preview = (page: Page) =>
  card(page).getByRole("switch", { name: "Preview" })

/** The studio with one stroke across it, and the pen off to one side. */
async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(250, 200)
  await page.mouse.down()
  await page.mouse.move(600, 200, { steps: 10 })
  await page.mouse.up()
  await page.mouse.move(450, 320)
  // Until the stroke is in the layer there is nothing on it to filter.
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()
}

/** Opens one from the palette, which leaves the hand on the keyboard. */
async function openFrom(page: Page, words: string, title: string) {
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByRole("combobox", { name: "Search commands" }).fill(words)
  await page.keyboard.press("Enter")
  await expect(page.getByRole("dialog", { name: title })).toBeVisible()
}

/** The stroke's own strip, clear of the card and of the pen. */
const strip = (page: Page) =>
  page.screenshot({ clip: { x: 240, y: 180, width: 370, height: 40 } })

test("the card stands over the bottom edge, which stays while it is up", async ({
  page,
}) => {
  await openStudio(page)
  await expect(edge(page, "bottom")).not.toHaveAttribute("data-shown", "true")

  await openFrom(page, "hue", "Hue/saturation")
  await expect(edge(page, "bottom")).toHaveAttribute("data-shown", "true")
  for (const side of ["left", "top", "right"])
    await expect(edge(page, side)).not.toHaveAttribute("data-shown", "true")
  // Once it has risen into place.
  await expect
    .poll(() => card(page).boundingBox())
    .toEqual({ x: 290, y: VIEW.height - 78 - 270, width: 320, height: 270 })

  // The same place for a card of one slider: its bottom edge never moves.
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)
  await expect(edge(page, "bottom")).not.toHaveAttribute("data-shown", "true")
  await openFrom(page, "blur", "Gaussian blur")
  await expect
    .poll(() => card(page).boundingBox())
    .toEqual({ x: 290, y: VIEW.height - 78 - 158, width: 320, height: 158 })
})

test("the keyboard has the whole card: sliders, switch, Cancel and Apply", async ({
  page,
}) => {
  await openStudio(page)
  const original = await strip(page)
  await openFrom(page, "brightness", "Brightness/contrast")

  // Tab goes round, past the numbers beside the sliders.
  const stops = [
    slider(page, "Brightness"),
    slider(page, "Contrast"),
    preview(page),
    button(page, "Cancel"),
    button(page, "Apply"),
  ]
  for (const stop of [...stops, stops[0]!]) {
    await expect(stop).toBeFocused()
    await page.keyboard.press("Tab")
  }

  await slider(page, "Brightness").focus()
  const brightness = card(page).getByRole("textbox", { name: "Brightness" })
  await page.keyboard.press("ArrowRight")
  await expect(brightness).toHaveValue("+1")
  await page.keyboard.press("Shift+ArrowRight")
  await expect(brightness).toHaveValue("+11")
  await page.keyboard.press("Shift+ArrowLeft")
  await page.keyboard.press("Shift+ArrowLeft")
  await expect(brightness).toHaveValue("\u22129")
  await page.keyboard.press("Home")
  await expect(brightness).toHaveValue("\u2212100")
  await page.keyboard.press("End")
  await expect.poll(() => strip(page)).not.toEqual(original)

  // Space shows the painting as it was, and as it will be.
  await preview(page).focus()
  await page.keyboard.press("Space")
  await expect(preview(page)).not.toBeChecked()
  await expect.poll(() => strip(page)).toEqual(original)
  await expect(brightness).toHaveValue("+100")
  await page.keyboard.press("Space")
  await expect.poll(() => strip(page)).not.toEqual(original)

  // Enter on Cancel cancels, and anywhere else applies, the switch included.
  await button(page, "Cancel").focus()
  await page.keyboard.press("Enter")
  await expect(card(page)).toHaveCount(0)
  await expect.poll(() => strip(page)).toEqual(original)

  await openFrom(page, "brightness", "Brightness/contrast")
  await page.keyboard.press("End")
  await preview(page).focus()
  await expect(button(page, "Apply")).toHaveAttribute("aria-disabled", "false")
  await page.keyboard.press("Enter")
  await expect(card(page)).toHaveCount(0)
  await expect.poll(() => strip(page)).not.toEqual(original)
  // One step, so one undo.
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(() => strip(page)).toEqual(original)
})

test("a press on the canvas puts the pixels back, and paints nothing", async ({
  page,
}) => {
  await openStudio(page)
  const original = await strip(page)
  await openFrom(page, "blur", "Gaussian blur")
  await page.keyboard.press("End")
  await expect.poll(() => strip(page)).not.toEqual(original)

  await page.mouse.move(300, 190)
  await page.mouse.down()
  await page.mouse.move(420, 212, { steps: 4 })
  await page.mouse.up()
  await page.mouse.move(450, 320)
  await expect(card(page)).toHaveCount(0)
  await expect.poll(() => strip(page)).toEqual(original)
})

test("a slow preview says so, and Apply waits for it", async ({ page }) => {
  // A GPU that is never done until it is told to be.
  await page.addInitScript(() => {
    const native = GPUQueue.prototype.onSubmittedWorkDone
    const held: (() => void)[] = []
    const gpu = {
      slow: false,
      land: () => held.splice(0).forEach((go) => go()),
    }
    Object.assign(window, { gpu })
    GPUQueue.prototype.onSubmittedWorkDone = function () {
      if (!gpu.slow) return native.call(this)
      return new Promise((resolve) => held.push(() => resolve(undefined)))
    }
  })
  const gpu = (slow: boolean) =>
    page.evaluate((slow) => {
      const { gpu } = window as unknown as {
        gpu: { slow: boolean; land(): void }
      }
      gpu.slow = slow
      if (!slow) gpu.land()
    }, slow)
  await openStudio(page)
  await openFrom(page, "blur", "Gaussian blur")
  await expect(card(page).getByRole("status")).toBeEmpty()

  await gpu(true)
  await page.keyboard.press("Shift+ArrowRight")
  await expect(card(page).getByRole("status")).toHaveText("Previewing…")
  await expect(button(page, "Apply")).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("Enter")
  await expect(button(page, "Apply")).toBeVisible()

  await gpu(false)
  await expect(card(page).getByRole("status")).toBeEmpty()
  await expect(button(page, "Apply")).toHaveAttribute("aria-disabled", "false")
  await page.keyboard.press("Enter")
  await expect(card(page)).toHaveCount(0)
})

test("a preview that stops says so, holds Apply, and comes back with the canvas", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = GPUAdapter.prototype.requestDevice
    let gate: Promise<unknown> = Promise.resolve()
    GPUAdapter.prototype.requestDevice = async function (...args) {
      await gate
      const device = await request.apply(this, args)
      Object.assign(window, {
        loseDevice() {
          gate = new Promise((give) =>
            Object.assign(window, { giveDevice: give })
          )
          device.destroy()
        },
      })
      return device
    }
  })
  const call = (name: string) =>
    page.evaluate(
      (name) => (window as unknown as Record<string, () => void>)[name]!(),
      name
    )
  await openStudio(page)
  const original = await strip(page)
  await openFrom(page, "brightness", "Brightness/contrast")
  await page.keyboard.press("End")
  await expect.poll(() => strip(page)).not.toEqual(original)
  const previewed = await strip(page)

  await call("loseDevice")
  await expect(card(page).getByRole("alert")).toHaveText(
    "Preview stoppedThe graphics card reset, so the layer is back as it was. The preview returns with the canvas."
  )
  // It grows upward: 70 for the message, and its foot where it was.
  await expect
    .poll(() => card(page).boundingBox())
    .toEqual({ x: 290, y: VIEW.height - 78 - 284, width: 320, height: 284 })
  await expect(edge(page, "bottom")).toHaveAttribute("data-shown", "true")
  await expect(button(page, "Apply")).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("Enter")
  await expect(card(page).getByRole("alert")).toBeVisible()

  await call("giveDevice")
  await expect(card(page).getByRole("alert")).toHaveCount(0)
  await expect(
    card(page).getByRole("textbox", { name: "Brightness" })
  ).toHaveValue("+100")
  await expect.poll(() => strip(page)).toEqual(previewed)
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)
  await expect.poll(() => strip(page)).toEqual(original)

  // Escape closes it stopped as well, and the canvas comes back by itself.
  await openFrom(page, "blur", "Gaussian blur")
  await call("loseDevice")
  await expect(card(page).getByRole("alert")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)
  await call("giveDevice")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await expect.poll(() => strip(page)).toEqual(original)
})

test("a selection with none of the layer in it says so, and holds Apply", async ({
  page,
}) => {
  // The tooltip is over the painting, and so in its colours, not the card's.
  await page.emulateMedia({ colorScheme: "dark" })
  await openStudio(page)
  await page.keyboard.press("m")
  await page.mouse.move(100, 240)
  await page.mouse.down()
  await page.mouse.move(250, 320, { steps: 6 })
  await page.mouse.up()
  await openFrom(page, "brightness", "Brightness/contrast")

  const chip = card(page).getByText("Empty selection")
  const why = page.locator('[data-slot="tooltip-content"]')
  await expect(chip).toBeVisible()
  await expect(button(page, "Apply")).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("End")
  await page.keyboard.press("Enter")
  await expect(card(page)).toBeVisible()

  // Tab stops at it, between Apply and the sliders.
  await button(page, "Apply").focus()
  await page.keyboard.press("Tab")
  await expect(chip).toBeFocused()
  await expect(why).toContainText(
    /None of Layer 1 is in the selection\s*nothing will change/
  )
  await expect(why).toHaveAttribute("data-paper", "light")
  await page.keyboard.press("Tab")
  await expect(slider(page, "Brightness")).toBeFocused()
  await expect(why).toHaveCount(0)
  await chip.hover()
  await expect(why).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)
})

test("the palette says there is nothing on a bare layer to filter", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByRole("combobox", { name: "Search commands" }).fill("blur")
  const option = page.getByRole("option", { name: /^Gaussian blur/ })
  await expect(option).toContainText("Nothing on Layer 1 yet")
  await expect(option).toHaveAttribute("aria-disabled", "true")
  await page.keyboard.press("Enter")
  await expect(option).toBeVisible()
})

test("a filter from the layer menu outlives the sheet it was asked for in", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(VIEW.width - 6, 200)
  await page.getByRole("button", { name: "Show layers" }).click()
  await page.getByTestId("layer-row-Layer 1").click({ button: "right" })
  const filters = page.getByRole("menuitem", { name: /^Filters/ })
  // Empty until the stroke is in the layer.
  await expect(filters).not.toHaveText("FiltersEmpty")
  await filters.hover()
  await page.getByRole("menuitem", { name: /^Hue/ }).click()
  await expect(card(page)).toBeVisible()

  // The sheet is not pinned, and goes as the pen leaves it for the card.
  await page.mouse.move(450, 400, { steps: 4 })
  await expect(page.getByTestId("layer-row-Layer 1")).toHaveCount(0)
  await expect(card(page)).toBeVisible()
  await expect(edge(page, "bottom")).toHaveAttribute("data-shown", "true")
})

test("feathering shows a soft band where the edge will fade, until it is hidden", async ({
  page,
}) => {
  // The ants leave a software GPU little time for anything else.
  test.slow()
  await openStudio(page)
  await page.keyboard.press("m")
  // Round some of the stroke, or a filter would have nothing in it.
  await page.mouse.move(250, 180)
  await page.mouse.down()
  await page.mouse.move(500, 320, { steps: 6 })
  await page.mouse.up()
  await page.mouse.move(450, 100)

  /** How dark the bare canvas is `out` pixels right of the selection. */
  const darkness = async (out: number) => {
    const shot = PNG.sync.read(
      await page.screenshot({
        clip: { x: 500 + out, y: 278, width: 4, height: 4 },
      })
    )
    let sum = 0
    for (let i = 0; i < shot.data.length; i += 4) sum += 255 - shot.data[i]!
    return sum / (shot.data.length / 4)
  }

  // A filter with a selection says it works inside it; a feather need not.
  await openFrom(page, "hue", "Hue/saturation")
  await expect(card(page).getByRole("status")).toHaveText("Within selection")
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)

  await openFrom(page, "feather", "Feather selection")
  await expect(card(page).getByRole("status")).toBeEmpty()
  const radius = card(page).getByRole("textbox", { name: "Radius" })
  await radius.fill("40")
  await radius.press("Tab")
  await expect.poll(() => darkness(8)).toBeGreaterThan(15)
  // Ink at 12%, and gone well before twice the radius.
  expect(await darkness(8)).toBeLessThan(35)
  expect(await darkness(84)).toBeLessThan(2)

  await preview(page).press("Space")
  await expect.poll(() => darkness(8)).toBeLessThan(2)
  await preview(page).press("Space")
  await expect.poll(() => darkness(8)).toBeGreaterThan(15)

  // Cancelled, it changed nothing and the next starts where the last applied.
  await page.keyboard.press("Escape")
  await expect(card(page)).toHaveCount(0)
  await expect.poll(() => darkness(8)).toBeLessThan(2)
  await openFrom(page, "feather", "Feather selection")
  await expect(radius).toHaveValue("10")
})
