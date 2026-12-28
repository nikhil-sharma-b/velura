import { expect, test, type Page } from "@playwright/test"

/**
 * The system states of app redesign 15 that the studio itself draws, on the
 * studio harness: a graphics device that stops, a painting on its way open or
 * that would not, and the top bar offline. The unsupported browser page is in
 * studio.spec.ts, and the sync icon's words in sync-icon.spec.ts.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const HARNESS = "http://127.0.0.1:3101/tests/harness/studio.html?size=1440x900"

const main = (page: Page) => page.getByRole("main")
const ready = (page: Page) =>
  expect(main(page)).toHaveAttribute("data-engine-status", "ready", {
    timeout: 15_000,
  })
const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name })
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })

/**
 * Devices that can be held back and refused. With `held` in the session's
 * storage the first is held back too.
 */
async function gateDevices(page: Page) {
  await page.addInitScript(() => {
    const request = GPUAdapter.prototype.requestDevice
    let wait: Promise<unknown> = sessionStorage.getItem("held")
      ? new Promise((give) => Object.assign(window, { giveDevice: give }))
      : Promise.resolve()
    GPUAdapter.prototype.requestDevice = async function (...args) {
      await wait
      const device = await request.apply(this, args)
      Object.assign(window, {
        loseDevice() {
          wait = new Promise((give, refuse) =>
            Object.assign(window, {
              giveDevice: give,
              refuseDevice: () => refuse(new Error("No device")),
            })
          )
          // Refused before it is asked for is not a failure of the page's.
          wait.catch(() => {})
          device.destroy()
        },
      })
      return device
    }
  })
}

const device = (
  page: Page,
  what: "loseDevice" | "giveDevice" | "refuseDevice"
) =>
  page.evaluate(
    (name) => (window as unknown as Record<string, () => void>)[name]!(),
    what
  )

async function stroke(page: Page) {
  await page.mouse.move(400, 450)
  await page.mouse.down()
  await page.mouse.move(1000, 450, { steps: 12 })
  await page.mouse.up()
}

/** How light the middle of the stroke is on the canvas. */
const ink = async (page: Page) => {
  const { PNG } = await import("pngjs")
  const shot = await page.screenshot({
    clip: { x: 699, y: 449, width: 3, height: 3 },
  })
  const { data } = PNG.sync.read(shot)
  return Math.min(...[0, 4, 8, 12, 16, 20, 24, 28, 32].map((i) => data[i]!))
}

test("a stopped canvas keeps its picture until it is restarted", async ({
  page,
}) => {
  await gateDevices(page)
  await page.goto(HARNESS)
  await ready(page)
  await stroke(page)
  await page.mouse.move(720, 700)
  await expect.poll(() => ink(page)).toBeLessThan(200)
  const painted = await ink(page)

  await device(page, "loseDevice")
  await expect(heading(page, "The canvas stopped drawing.")).toBeVisible()
  await expect(main(page)).toContainText(
    "The graphics card reset. Your painting is safe; nothing you drew is lost."
  )
  // The last frame, under 85% of its paper.
  const veiled = await ink(page)
  expect(veiled).toBeGreaterThan(painted)
  expect(veiled).toBeLessThan(250)

  const restart = button(page, "Restart canvas")
  const before = (await restart.boundingBox())!
  await restart.click()
  const restarting = button(page, "Restarting…")
  await expect(restarting).toHaveAttribute("aria-disabled", "true")
  expect((await restarting.boundingBox())!.width).toBe(before.width)
  await expect(heading(page, "The canvas stopped drawing.")).toBeVisible()

  await device(page, "giveDevice")
  await ready(page)
  await expect(page.getByTestId("canvas-stopped")).toHaveCount(0)
  await expect.poll(() => ink(page)).toBe(painted)
})

test("a canvas that will not restart offers the page again", async ({
  page,
}) => {
  await gateDevices(page)
  await page.goto(HARNESS)
  await ready(page)
  await stroke(page)

  await device(page, "loseDevice")
  await button(page, "Restart canvas").click()
  await device(page, "refuseDevice")
  await expect(heading(page, "The canvas still can't draw.")).toBeVisible({
    timeout: 15_000,
  })
  await expect(main(page)).toContainText(
    "Reload the page to start the graphics card fresh. Your painting is saved."
  )
  // The same button, so the keyboard has not been dropped.
  await expect(button(page, "Reload page")).toBeFocused()

  await button(page, "Reload page").click()
  await ready(page)
})

test("a painting on its way open shows its title, and its picture blurred", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("held", "yes")
    const picture = document.createElement("canvas")
    picture.width = 144
    picture.height = 90
    Object.assign(window, { openingPreview: picture.toDataURL() })
  })
  await gateDevices(page)
  await page.goto(HARNESS)

  await expect(page.getByTestId("opening-screen")).toContainText("Harness")
  await expect(page.getByTestId("opening-preview")).toHaveCSS(
    "filter",
    "blur(12px)"
  )
  await button(page, "Opening…").hover()
  await expect(page.getByRole("tooltip")).toHaveText("Opening…")
  for (const name of ["Undo", "Redo", "Share & export"])
    await expect(button(page, name)).toHaveAttribute("aria-disabled", "true")

  await device(page, "giveDevice")
  await ready(page)
  await expect(page.getByTestId("opening-screen")).toHaveCount(0)
})

test("a painting that would not open can be tried again", async ({ page }) => {
  await page.goto(`${HARNESS}&unreachable`)
  await expect(heading(page, "Couldn't open Harness.")).toBeVisible()
  await expect(main(page)).toContainText(
    "Check your connection and try again. Nothing in it has changed."
  )
  await expect(
    page.getByRole("link", { name: "Back to library" })
  ).toHaveAttribute("href", "/library")
  await expect(page.getByTestId("sync-status")).toHaveCount(0)

  await page.evaluate(() => window.fakeCloud.setUnreachable(false))
  await button(page, "Try again").click()
  await ready(page)
  await expect(heading(page, "Couldn't open Harness.")).toHaveCount(0)
})

test("what is not yet in is loaded behind the painting, and says how far", async ({
  page,
}) => {
  // Every read off this device is slow once asked, so the loading can be seen.
  await page.addInitScript(() => {
    const read = FileSystemFileHandle.prototype.getFile
    FileSystemFileHandle.prototype.getFile = async function () {
      if (sessionStorage.getItem("slow"))
        await new Promise((resolve) => setTimeout(resolve, 400))
      return read.call(this)
    }
  })
  await gateDevices(page)
  await page.goto(
    "http://127.0.0.1:3101/tests/harness/studio.html?size=2880x1800"
  )
  await ready(page)
  for (const y of [120, 450, 780]) {
    await page.mouse.move(100, y)
    await page.mouse.down()
    await page.mouse.move(1340, y, { steps: 12 })
    await page.mouse.up()
  }
  // Fitted, all of it is seen; close in, most of it is not.
  await page.mouse.move(720, 450)
  await page.keyboard.down("Control")
  for (let turn = 0; turn < 6; turn++) await page.mouse.wheel(0, -200)
  await page.keyboard.up("Control")

  await device(page, "loseDevice")
  await page.evaluate(() => sessionStorage.setItem("slow", "yes"))
  await button(page, "Restart canvas").click()
  await device(page, "giveDevice")
  await ready(page)

  const slot = page.getByRole("button", {
    name: /^Loading the rest of the painting · \d+%$/,
  })
  await expect(slot).toBeVisible()
  for (const name of ["Undo", "Redo", "Share & export"])
    await expect(button(page, name)).toHaveAttribute("aria-disabled", "true")
  await expect(slot).toHaveCount(0, { timeout: 20_000 })
})

test("offline, the painting can still be exported", async ({
  page,
  context,
}) => {
  await page.goto(HARNESS)
  await ready(page)
  await context.setOffline(true)
  await expect(page.getByTestId("sync-status")).toHaveAttribute(
    "data-sync-state",
    "offline"
  )
  await stroke(page)
  await page.mouse.move(720, 8)
  await expect(button(page, "Share & export")).not.toHaveAttribute(
    "aria-disabled",
    "true"
  )
})
