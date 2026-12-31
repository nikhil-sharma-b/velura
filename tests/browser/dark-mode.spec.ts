import type { Locator, Page } from "@playwright/test"
import { PNG } from "pngjs"

import { openSettings } from "./open-settings"
import {
  expect,
  openBrushCard,
  openBrushEditor,
  showLayers,
  test,
} from "./studio-test"

/**
 * Dark mode in the studio (app redesign 17). The theme is for the page and for
 * what floats over the painting; what lies on the painting is read against its
 * paper, which is white whatever the theme. The tokens themselves are held to
 * DESIGN.md by tests/unit/design-tokens.test.ts.
 */

test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" })

const INK = { light: [30, 28, 25], dark: [236, 230, 218] }
const PAPER_RAISED = { light: [251, 249, 244], dark: [36, 34, 31] }

async function openStudio(page: Page, recent: string[] = []) {
  await page.addInitScript(
    (colours) =>
      localStorage.setItem(
        "velura.palettes",
        JSON.stringify({ recent: colours, palettes: [] })
      ),
    recent
  )
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

/** A colour an element is drawn in, as sRGB bytes and an opacity. */
const colourOf = (
  element: Locator,
  property: "backgroundColor" | "borderTopColor" | "color"
) =>
  element.evaluate((node, name) => {
    const context = document.createElement("canvas").getContext("2d")!
    context.fillStyle = getComputedStyle(node)[name]
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, alpha] = context.getImageData(0, 0, 1, 1).data
    return { rgb: [r, g, b], alpha: alpha / 255 }
  }, property)

/** To the byte or two that a faint colour loses on its way through a canvas. */
function expectRgb(seen: number[], wanted: number[], by = 1) {
  for (const [i, value] of wanted.entries())
    expect(Math.abs(seen[i] - value)).toBeLessThanOrEqual(by)
}

const title = (page: Page) =>
  page.getByTestId("edge-top").getByText("Untitled", { exact: true })
const pill = (page: Page) => page.locator("[data-slot=tooltip-content]")

test("the edges follow the painting's paper, and a card over it the theme", async ({
  page,
}) => {
  await openStudio(page)
  const card = await openBrushCard(page)
  for (const theme of ["dark", "light", "dark"] as const) {
    await expect(page.locator("html")).toHaveClass(new RegExp(theme))
    expectRgb((await colourOf(title(page), "color")).rgb, INK.light)
    expectRgb(
      (await colourOf(card, "backgroundColor")).rgb,
      PAPER_RAISED[theme]
    )
    expectRgb((await colourOf(card, "color")).rgb, INK[theme])
    await page.keyboard.press("d")
  }
})

test("a tooltip follows what it lies on: the painting, or a card", async ({
  page,
}) => {
  await openStudio(page)
  // Beside the left edge, over the painting: the dark pill, and its faint key.
  await page
    .getByRole("button", { name: /^Eraser/ })
    .first()
    .hover()
  await expect(pill(page)).toHaveText(/^Eraser tool/)
  expectRgb((await colourOf(pill(page), "backgroundColor")).rgb, INK.light)
  expectRgb(
    (await colourOf(pill(page).locator("kbd").first(), "color")).rgb,
    [163, 156, 144]
  )
  /** Away from every control, or the last tooltip would hold on. */
  const rest = async () => {
    await page.mouse.move(600, 450, { steps: 4 })
    await expect(pill(page)).toHaveCount(0)
  }

  // Over the layer sheet, mostly: the light one.
  await showLayers(page)
  await rest()
  await page.getByRole("button", { name: "Hide Layer 1" }).hover()
  await expect(pill(page)).toHaveText(/^Hide layer/)
  expectRgb((await colourOf(pill(page), "backgroundColor")).rgb, INK.dark)

  // The sheet's own button, whose tooltip stands clear of the sheet.
  await rest()
  await page.getByRole("button", { name: "Collapse layers" }).hover()
  await expect(pill(page)).toHaveText(/Collapse layers/)
  const [tip, sheet] = await Promise.all(
    [pill(page), page.locator("aside.raised")].map((box) => box.boundingBox())
  )
  const inside =
    ((Math.min(tip!.x + tip!.width, sheet!.x + sheet!.width) - tip!.x) *
      (tip!.y + tip!.height - Math.max(tip!.y, sheet!.y))) /
    (tip!.width * tip!.height)
  expect(inside).toBeLessThan(0.5)
  expectRgb((await colourOf(pill(page), "backgroundColor")).rgb, INK.light)
})

test("a tooltip in a dialog is the theme's", async ({ page }) => {
  await openStudio(page)
  const dialog = await openSettings(page, "Keyboard shortcuts")
  // Not Close, whose tooltip stands half out of the dialog, on the painting.
  await dialog.getByRole("button", { name: "Reset all" }).hover()
  await expect(pill(page)).toHaveText(/^Nothing to reset/)
  expectRgb((await colourOf(pill(page), "backgroundColor")).rgb, INK.dark)
})

test("over dark paper the edges take the dark rules, and a stronger fade", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await openStudio(page)
  // No document has dark paper yet, so the page is told of one.
  await page
    .getByRole("main")
    .evaluate((main) => main.setAttribute("data-paper", "dark"))
  // A button since 39, it fades to its colour, once there are frames to.
  await expect(title(page)).toHaveCSS("color", `rgb(${INK.dark.join(", ")})`)

  /** Each stop of the first veil, the left: how opaque it is, and where. */
  const veil = () =>
    page
      .locator(".edge-veil")
      .first()
      .evaluate((element) =>
        [
          ...getComputedStyle(element).backgroundImage.matchAll(
            /\/ ([\d.]+)\) ([\d.]+)%/g
          ),
        ].map(([, opacity, at]) => [Number(opacity), Number(at)])
      )
  const dark = await veil()
  await page
    .getByRole("main")
    .evaluate((main) => main.setAttribute("data-paper", "light"))
  const light = await veil()
  for (const [stops, hold] of [
    [dark, 15],
    [light, 5],
  ] as const) {
    expect(stops).toHaveLength(11)
    expect(stops[0]).toEqual([0.96, hold])
    expect(stops.at(-1)).toEqual([0, 100])
    // It eases off at both ends, so neither shows as a line on the painting.
    const falls = stops.slice(1).map(([opacity], i) => stops[i][0] - opacity)
    const steepest = Math.max(...falls)
    expect(Math.min(...falls)).toBeGreaterThan(0)
    expect(falls[0]).toBeLessThan(steepest / 2)
    expect(falls.at(-1)).toBeLessThan(steepest / 20)
  }

  // A card over it is still the theme's.
  const card = await openBrushCard(page)
  expectRgb((await colourOf(card, "backgroundColor")).rgb, PAPER_RAISED.light)
})

test("a paint too dark for the card has a ring in dark, and is still itself", async ({
  page,
}) => {
  const recent = ["#d9542b", "#1e1c19", "#4a4740", "#5b4e6e"]
  await openStudio(page, recent)
  const edge = page.getByRole("button", { name: "Paint with #1e1c19" })
  const ring = await colourOf(edge, "borderTopColor")
  expectRgb(ring.rgb, INK.dark, 4)
  expect(ring.alpha).toBeCloseTo(0.24, 1)

  await page.getByRole("button", { name: "Colour", exact: true }).click()
  const swatch = (hex: string) =>
    page.getByRole("button", { name: `Recent colour ${hex}` })
  for (const [hex, ringed] of [
    ["#d9542b", false],
    ["#1e1c19", true],
    ["#4a4740", true],
    ["#5b4e6e", false],
  ] as const) {
    const { rgb, alpha } = await colourOf(swatch(hex), "borderTopColor")
    expect({ hex, alpha }).toEqual({ hex, alpha: ringed ? 1 : 0 })
    if (ringed) expectRgb(rgb, [168, 160, 148])
    await expect(swatch(hex)).toHaveAttribute(
      "style",
      new RegExp(
        `rgb\\(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")}\\)`
      )
    )
  }

  await page.keyboard.press("Escape")
  await page.keyboard.press("d")
  await page.getByRole("button", { name: "Colour", exact: true }).click()
  expect((await colourOf(swatch("#1e1c19"), "borderTopColor")).alpha).toBe(0)
})

/** Where the painting's left edge is on the screen, from the box's clip. */
async function paperLeft(page: Page) {
  const d = await page
    .locator("svg", { has: page.getByTestId("transform-box-off-paper") })
    .locator("clipPath path")
    .getAttribute("d")
  const corners = d!.split("ZM")[1]!.replace("Z", "").split("L")
  return Math.min(...corners.map((corner) => Number(corner.split(",")[0])))
}

test("a transform box is seen on the painting and past its edge", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(600, 400)
  await page.mouse.down()
  await page.mouse.move(900, 500, { steps: 8 })
  await page.mouse.up()
  // Clear of the edges' tools, which would lie over it.
  for (let i = 0; i < 4; i++) await page.keyboard.press("-")
  await page
    .getByRole("button", { name: /^(Move|Transform)/ })
    .first()
    .click()
  const box = page
    .locator("svg", { has: page.getByTestId("transform-box-off-paper") })
    .locator("polygon")
  await expect(box).toBeAttached()
  // Out over the left edge of the paper, with half of it still on the paper.
  const whole = (await box.boundingBox())!
  const middle = whole.x + whole.width / 2
  const hold = [middle + 40, whole.y + (whole.height * 3) / 4] as const
  await page.mouse.move(...hold)
  await page.mouse.down()
  await page.mouse.move(hold[0] + (await paperLeft(page)) - middle, hold[1], {
    steps: 8,
  })
  await page.mouse.up()

  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  const area = (await canvas.boundingBox())!
  const shot = PNG.sync.read(await page.screenshot({ clip: area }))
  const lightness = (x: number, y: number) =>
    shot.data[(Math.round(y) * shot.width + Math.round(x)) * 4]!
  const points = (await box.getAttribute("points"))!
    .split(" ")
    .map((point) => point.split(",").map(Number))
  const left = Math.min(...points.map(([px]) => px!))
  const right = Math.max(...points.map(([px]) => px!))
  const top = Math.min(...points.map(([, py]) => py!))
  /** The most a line of the box differs from what it lies on, down a column. */
  const stands = (x: number) =>
    Math.max(
      ...[-1, 0, 1].map((dy) =>
        Math.abs(lightness(x, top + dy) - lightness(x, top - 6))
      )
    )
  expect(lightness(left + 20, top - 6)).toBeLessThan(40)
  expect(stands(left + 20)).toBeGreaterThan(100)
  expect(lightness(right - 20, top - 6)).toBeGreaterThan(240)
  expect(stands(right - 20)).toBeGreaterThan(100)
})

test("what is drawn in the theme's ink by script is drawn again for D", async ({
  page,
}) => {
  await openStudio(page)
  const editor = await openBrushEditor(page)
  /** How light the ink of each drawing is: the tip's picture and the stroke. */
  const inks = () =>
    editor.locator("canvas").evaluateAll((canvases: HTMLCanvasElement[]) =>
      canvases.map((canvas) => {
        const { data } = canvas
          .getContext("2d")!
          .getImageData(0, 0, canvas.width, canvas.height)
        let light = 0
        let count = 0
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3] > 200) {
            light += data[i]
            count++
          }
        return count && light / count > 128 ? "light" : "dark"
      })
    )
  await expect.poll(inks).toEqual(["light", "light"])
  await page.keyboard.press("d")
  await expect.poll(inks).toEqual(["dark", "dark"])
  await page.keyboard.press("d")
  await expect.poll(inks).toEqual(["light", "light"])
})

test("a graphics device that stops leaves the painting's paper, and one that never starts the theme's", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...args) {
      if (sessionStorage.getItem("no-device")) throw new Error("No device")
      const device = await request.apply(this, args)
      Object.assign(window, { loseDevice: () => device.destroy() })
      return device
    }
  })
  const main = page.getByRole("main")
  const says = (name: string) => page.getByRole("heading", { name })
  await openStudio(page)
  await page.evaluate(() => {
    sessionStorage.setItem("no-device", "yes")
    ;(window as unknown as { loseDevice(): void }).loseDevice()
  })
  const stopped = says("The canvas stopped drawing.")
  expectRgb((await colourOf(stopped, "color")).rgb, INK.light)
  await page.getByRole("button", { name: "Restart canvas" }).click()
  await expect(main).toHaveAttribute("data-engine-status", "failed")
  const still = says("The canvas still can't draw.")
  expectRgb((await colourOf(still, "color")).rgb, INK.light)

  await page.reload()
  await expect(main).toHaveAttribute("data-engine-status", "failed")
  const never = page.getByRole("heading", { name: /^Couldn't open/ })
  expectRgb((await colourOf(never, "color")).rgb, INK.dark)
})
