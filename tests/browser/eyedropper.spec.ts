import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/**
 * The eyedropper over the art (app redesign 05, 5e and 5f): the loupe that
 * says what would be picked, and the ways there are to pick it.
 */

/** Bare white paper, under where the colour picker stands. */
const MIDDLE = { x: 640, y: 360 }
/** The surround, which is not white. */
const SURROUND = { x: 8, y: 600 }
/** Longer than a colour takes to read on a software GPU. */
const READ_MS = 1000
const VERMILION = "rgb(217, 84, 43)"
const WHITE = "rgb(255, 255, 255)"

const loupe = (page: Page) => page.getByTestId("eyedropper-loupe")
const sampled = (page: Page) => page.getByTestId("loupe-sampled")
const current = (page: Page) => page.getByTestId("loupe-current")
const swatch = (page: Page) =>
  page.getByRole("button", { name: "Colour", exact: true })
const picker = (page: Page) => page.getByTestId("colour-panel")
const undo = (page: Page) => page.getByRole("button", { name: "Undo" })

/** The studio with vermilion in the hand. */
async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.getByRole("button", { name: "Paint with #d9542b" }).click()
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
}

async function openPicker(page: Page) {
  await openStudio(page)
  await swatch(page).click()
  await expect(picker(page)).toBeVisible()
}

type At = { x: number; y: number }

/** Fingers, by the points still down: Alt is 1 in `modifiers`. */
async function openTouch(page: Page) {
  const session = await page.context().newCDPSession(page)
  return (
    type: "touchStart" | "touchMove" | "touchEnd",
    points: At[] = [],
    modifiers = 0
  ) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      modifiers,
      touchPoints: points.map((point, id) => ({ ...point, id })),
    })
}

const armFromPicker = (page: Page) =>
  picker(page).getByRole("button", { name: "Eyedropper" }).click()

test("the picker's eyedropper takes one colour, and the picker is out of its way", async ({
  page,
}) => {
  await openPicker(page)
  const button = picker(page).getByRole("button", { name: "Eyedropper" })
  await button.hover()
  await expect(page.getByRole("tooltip")).toHaveText(
    /^Eyedropper\s*Hold\s*(⌥|Alt)$/
  )

  await button.click()
  await expect(picker(page)).toBeHidden()
  await page.mouse.click(MIDDLE.x, MIDDLE.y)
  await expect(swatch(page)).toHaveCSS("background-color", WHITE)
  await expect(picker(page)).toBeVisible()
  await expect(
    picker(page).getByRole("textbox", { name: "Hex colour" })
  ).toHaveValue("FFFFFF")
  await expect(undo(page)).toBeDisabled()

  // One pick: the next press paints, and closes the picker.
  await page.mouse.move(200, 200)
  await page.mouse.down()
  await page.mouse.move(300, 240, { steps: 6 })
  await page.mouse.up()
  await expect(undo(page)).toBeEnabled()
  await expect(picker(page)).toHaveCount(0)
})

test("Escape puts the eyedropper down and brings the picker back", async ({
  page,
}) => {
  await openPicker(page)
  const button = picker(page).getByRole("button", { name: "Eyedropper" })
  await button.focus()
  await page.keyboard.press("Enter")
  await expect(picker(page)).toBeHidden()
  await page.keyboard.press("Escape")
  await expect(picker(page)).toBeVisible()
  await expect(button).toBeFocused()
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await page.keyboard.press("Escape")
  await expect(picker(page)).toHaveCount(0)
})

test("the loupe has the sampled colour over the current one, and its hex below", async ({
  page,
}) => {
  await openPicker(page)
  await armFromPicker(page)
  await page.mouse.move(MIDDLE.x, MIDDLE.y)
  await expect(loupe(page)).toBeVisible()
  await expect(sampled(page)).toHaveCSS("background-color", WHITE)
  await expect(current(page)).toHaveCSS("background-color", VERMILION)
  const hex = loupe(page).getByText("#FFFFFF")
  await expect(hex).toBeVisible()

  // Centred on the point it reads, with the hex 8 under the lens.
  const lens = (await page.getByTestId("loupe-lens").boundingBox())!
  expect(lens).toEqual({
    x: MIDDLE.x - 36,
    y: MIDDLE.y - 36,
    width: 72,
    height: 72,
  })
  const pill = (await hex.boundingBox())!
  expect(pill.y).toBeCloseTo(lens.y + lens.height + 8, 0)
  expect(pill.x + pill.width / 2).toBeCloseTo(MIDDLE.x, 0)
  // Nothing has been picked by looking.
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)

  // Picked, both halves are the new colour for a moment, and then it goes.
  const both = page.waitForFunction((picked) => {
    const style = (name: string) =>
      getComputedStyle(document.querySelector(`[data-testid="${name}"]`)!)
    return (
      style("eyedropper-loupe").opacity === "1" &&
      style("loupe-sampled").backgroundColor === picked &&
      style("loupe-current").backgroundColor === picked
    )
  }, WHITE)
  await page.mouse.down()
  await both
  await page.mouse.up()
  await expect(loupe(page)).toHaveCSS("opacity", "0")
})

test("by the bottom of the window the hex goes over the lens", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.down("Alt")
  await page.mouse.move(200, 690)
  await expect(loupe(page)).toBeVisible()
  const lens = (await page.getByTestId("loupe-lens").boundingBox())!
  const pill = (await loupe(page).getByText(/^#/).boundingBox())!
  expect(pill.y + pill.height).toBeCloseTo(lens.y - 8, 0)
  await page.keyboard.up("Alt")
})

test("held, the key picks as often as it is pressed and leaves the picker open", async ({
  page,
}) => {
  await openPicker(page)
  await page.mouse.move(200, 360)
  await page.keyboard.down("Alt")
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await page.mouse.click(200, 360)
  await expect(swatch(page)).not.toHaveCSS("background-color", VERMILION)
  await expect(picker(page)).toBeVisible()
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await page.keyboard.up("Alt")
  await expect(loupe(page)).toHaveCSS("opacity", "0")
  await expect(undo(page)).toBeDisabled()
})

test("the key shows no loupe where it does not pick", async ({ page }) => {
  await openStudio(page)
  // In the middle of a stroke.
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(560, 320, { steps: 4 })
  await page.keyboard.down("Alt")
  await page.mouse.move(620, 340, { steps: 4 })
  await expect(loupe(page)).toHaveCSS("opacity", "0")
  await page.mouse.up()
  // Still held, the next press would.
  await page.mouse.move(640, 360)
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await page.keyboard.up("Alt")

  // With a selection tool it takes from the selection instead.
  await page.keyboard.press("l")
  await page.keyboard.down("Alt")
  await page.mouse.move(600, 360)
  await page.waitForTimeout(200)
  await expect(loupe(page)).toHaveCSS("opacity", "0")
  await page.keyboard.up("Alt")
})

test("a finger aims with the loupe and picks as it lifts", async ({ page }) => {
  await openPicker(page)
  const send = await openTouch(page)

  await armFromPicker(page)
  await send("touchStart", [{ x: 100, y: 360 }])
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await send("touchMove", [{ x: 400, y: 360 }])
  await send("touchMove", [MIDDLE])
  await expect(sampled(page)).toHaveCSS("background-color", WHITE)
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await send("touchEnd")
  await expect(swatch(page)).toHaveCSS("background-color", WHITE)
  await expect(picker(page)).toBeVisible()

  // The same with the key held.
  await page.getByRole("button", { name: "Paint with #d9542b" }).click()
  await swatch(page).click()
  await expect(picker(page)).toHaveCount(0)
  await page.keyboard.down("Alt")
  await send("touchStart", [{ x: 100, y: 360 }], 1)
  await send("touchMove", [MIDDLE], 1)
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await send("touchEnd", undefined, 1)
  await expect(swatch(page)).toHaveCSS("background-color", WHITE)
  await page.keyboard.up("Alt")
  await expect(undo(page)).toBeDisabled()
})

test("two fingers move the view and pick nothing, and the eyedropper stays up", async ({
  page,
}) => {
  await openStudio(page)
  const send = await openTouch(page)
  const zoom = page.getByRole("textbox", { name: "Zoom level" })
  const was = await zoom.inputValue()
  await page.getByRole("button", { name: "Eyedropper" }).click()
  const pinch = async (modifiers = 0) => {
    await send("touchStart", [MIDDLE], modifiers)
    await send("touchStart", [MIDDLE, { x: 740, y: 360 }], modifiers)
    await send("touchMove", [MIDDLE, { x: 800, y: 360 }], modifiers)
    await send("touchEnd", [MIDDLE], modifiers)
    await send("touchEnd", [], modifiers)
  }
  await pinch()
  await expect(zoom).not.toHaveValue(was)
  await page.waitForTimeout(READ_MS)
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await expect(
    page.getByRole("button", { name: "Eyedropper" })
  ).toHaveAttribute("aria-pressed", "true")

  // The same with the key held.
  await page.keyboard.press("Escape")
  await page.keyboard.down("Alt")
  await pinch(1)
  await page.keyboard.up("Alt")
  await page.waitForTimeout(READ_MS)
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await expect(undo(page)).toBeDisabled()
})

test("a palm does not take over from a pen that is aiming", async ({
  page,
}) => {
  await openStudio(page)
  const send = await openTouch(page)
  const session = await page.context().newCDPSession(page)
  const pen = (type: "mousePressed" | "mouseReleased" | "mouseMoved") =>
    session.send("Input.dispatchMouseEvent", {
      type,
      ...MIDDLE,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: 1,
      pointerType: "pen",
    })
  await page.getByRole("button", { name: "Eyedropper" }).click()
  await pen("mousePressed")
  await send("touchStart", [{ x: 100, y: 360 }])
  await send("touchEnd")
  await page.waitForTimeout(READ_MS)
  await expect(
    page.getByRole("button", { name: "Eyedropper" })
  ).toHaveAttribute("aria-pressed", "true")
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await pen("mouseReleased")
  await expect(swatch(page)).toHaveCSS("background-color", WHITE)
})

test("the key let go of before a finger lifts picks nothing", async ({
  page,
}) => {
  await openStudio(page)
  const send = await openTouch(page)
  await page.keyboard.down("Alt")
  await send("touchStart", [MIDDLE], 1)
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await page.keyboard.up("Alt")
  await expect(loupe(page)).toHaveCSS("opacity", "0")
  await send("touchEnd")
  await page.waitForTimeout(READ_MS)
  await expect(swatch(page)).toHaveCSS("background-color", VERMILION)
  await expect(undo(page)).toBeDisabled()
})

test("the loupe names the colour that was picked, however quick the press", async ({
  page,
}) => {
  await openPicker(page)
  await armFromPicker(page)
  await page.mouse.move(SURROUND.x, SURROUND.y)
  await expect(loupe(page)).toBeVisible()
  await expect(sampled(page)).not.toHaveCSS("background-color", WHITE)
  const named = page.waitForFunction(
    (picked) => {
      const element = (name: string) =>
        document.querySelector<HTMLElement>(`[data-testid="${name}"]`)!
      const colour = (name: string) =>
        getComputedStyle(element(name)).backgroundColor
      return (
        getComputedStyle(element("eyedropper-loupe")).opacity === "1" &&
        element("eyedropper-loupe").textContent === "#FFFFFF" &&
        colour("loupe-sampled") === picked &&
        colour("loupe-current") === picked
      )
    },
    WHITE,
    { timeout: 5000 }
  )
  await page.mouse.click(MIDDLE.x, MIDDLE.y)
  await named
})

test("with the hex field in use, a held key still shows what it would pick", async ({
  page,
}) => {
  await openPicker(page)
  await picker(page).getByRole("textbox", { name: "Hex colour" }).click()
  await page.keyboard.down("Alt")
  await page.mouse.move(200, 360)
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await expect(page.getByTestId("size-cursor")).toBeHidden()
  await page.keyboard.up("Alt")
  await expect(loupe(page)).toHaveCSS("opacity", "0")
})

test("bound to another key, holding that one picks", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "velura.keybinds",
      JSON.stringify({ "tool.eyedropper": ["y"] })
    )
  )
  await openStudio(page)
  await page.mouse.move(MIDDLE.x, MIDDLE.y)
  await page.keyboard.down("y")
  await expect(loupe(page)).toHaveCSS("opacity", "1")
  await page.mouse.down()
  await page.mouse.up()
  await expect(swatch(page)).toHaveCSS("background-color", WHITE)
  await page.keyboard.up("y")
  await expect(undo(page)).toBeDisabled()
})

test("the current swatch puts the eyedropper down and shows the picker", async ({
  page,
}) => {
  await openStudio(page)
  await page.getByRole("button", { name: "Eyedropper" }).click()
  await swatch(page).click()
  await expect(picker(page)).toBeVisible()
  await armFromPicker(page)
  await expect(picker(page)).toBeHidden()
  await swatch(page).click()
  await expect(picker(page)).toBeVisible()
  await swatch(page).click()
  await expect(picker(page)).toHaveCount(0)
})
