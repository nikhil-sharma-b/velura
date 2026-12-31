import type { Page } from "@playwright/test"

import {
  brushCard,
  brushDot,
  expect,
  openBrushCard,
  openBrushEditor,
  test,
} from "./studio-test"

const WIDTH = 200
const HEIGHT = 120

/** The engine seam, driven directly: does the chosen colour reach the pixels? */
test.describe("the ink the engine paints in", () => {
  async function openCanvas(page: Page) {
    await page.goto("http://127.0.0.1:3101/tests/harness/")
    await page.waitForFunction(() => !!window.engine)
    await page.evaluate(
      async ([width, height]) => {
        window.remountEngine()
        await window.engine.dispatch({
          type: "resize",
          width,
          height,
          devicePixelRatio: 1,
        })
        await window.engine.dispatch({ type: "initialize" })
        const state = window.engine.getSnapshot()
        if (state.status !== "ready")
          throw new Error(state.error ?? state.status)
        await window.engine.dispatch({ type: "setStabilization", strength: 0 })
        await window.engine.dispatch({ type: "setBrush", radius: 10 })
      },
      [WIDTH, HEIGHT]
    )
    return (await page.locator("canvas").boundingBox())!
  }

  async function stroke(page: Page, origin: { x: number; y: number }) {
    await page.mouse.move(origin.x + 40, origin.y + 60)
    await page.mouse.down()
    await page.mouse.move(origin.x + 160, origin.y + 60, { steps: 20 })
    await page.mouse.up()
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    )
  }

  test("a chosen hex is what lands on the canvas, and comes back as itself", async ({
    page,
  }) => {
    const origin = await openCanvas(page)
    await page.evaluate(() =>
      window.engine.dispatch({ type: "setColor", hex: "#c08a4d" })
    )
    expect(
      await page.evaluate(() => window.engine.getSnapshot().color.hex)
    ).toBe("#c08a4d")
    await stroke(page, origin)

    // Sampling the painted pixel back reports the same hex: the round trip
    // through linear light and the display transform loses nothing an artist
    // could name.
    const sampled = await page.evaluate(
      async () => (await window.engine.sampleColor(100, 60)).hex
    )
    expect(sampled).toBe("#c08a4d")
  })

  test("a hex that is not a colour is refused rather than painted", async ({
    page,
  }) => {
    await openCanvas(page)
    const before = await page.evaluate(
      () => window.engine.getSnapshot().color.hex
    )
    await expect(
      page.evaluate(() =>
        window.engine.dispatch({ type: "setColor", hex: "chartreuse" })
      )
    ).rejects.toThrow(/Not a colour/)
    expect(
      await page.evaluate(() => window.engine.getSnapshot().color.hex)
    ).toBe(before)
  })
})

/** The picker, in the studio the artist actually opens (app redesign 05). */
test.describe("the colour picker", () => {
  const picker = (page: Page) => page.getByTestId("colour-panel")
  const swatch = (page: Page) =>
    page.getByRole("button", { name: "Colour", exact: true })
  const hexField = (page: Page) =>
    page.getByRole("textbox", { name: "Hex colour" })
  const recent = (page: Page) =>
    page.getByTestId("recent-colours").getByRole("button")
  const undo = (page: Page) => page.getByRole("button", { name: "Undo" })

  async function openStudio(page: Page) {
    await page.goto("/")
    await expect(page.getByRole("main")).toHaveAttribute(
      "data-engine-status",
      "ready"
    )
  }

  /** Where the picker ends up, once it has risen into place. */
  async function pickerBox(page: Page) {
    await picker(page).evaluate((element) =>
      Promise.all(
        element.parentElement!.getAnimations().map((each) => each.finished)
      )
    )
    return (await picker(page).boundingBox())!
  }

  async function openPicker(page: Page) {
    await openStudio(page)
    await swatch(page).click()
    await expect(picker(page)).toBeVisible()
  }

  /** What this browser kept from before: palettes, and colours painted with. */
  async function keep(
    page: Page,
    kept: {
      recent?: string[]
      palettes?: { id: string; name: string; colors: string[] }[]
    }
  ) {
    await page.addInitScript(
      (state) => {
        if (!localStorage.getItem("velura.palettes"))
          localStorage.setItem("velura.palettes", JSON.stringify(state))
      },
      { recent: [], palettes: [], ...kept }
    )
  }

  /** Clear of the picker, which stands in the middle of the window. */
  async function stroke(page: Page) {
    await page.mouse.move(200, 200)
    await page.mouse.down()
    await page.mouse.move(320, 260, { steps: 8 })
    await page.mouse.up()
  }

  const currentColour = (page: Page) =>
    page.getByTestId("current-colour").getAttribute("data-colour")

  test("opens 16 above the swatches, over the middle of them, and moves nothing", async ({
    page,
  }) => {
    await openStudio(page)
    const colours = page.getByRole("group", { name: "Colours" })
    const before = (await colours.boundingBox())!
    const dot = await brushDot(page).boundingBox()
    await swatch(page).click()
    const box = await pickerBox(page)
    expect(box.width).toBe(300)
    expect(box.y + box.height).toBeCloseTo(before.y - 16, 0)
    expect(box.x + box.width / 2).toBeCloseTo(before.x + before.width / 2, 0)
    expect(await colours.boundingBox()).toEqual(before)
    expect(await brushDot(page).boundingBox()).toEqual(dot)
  })

  test("Escape closes it, and so does a stroke, which lands", async ({
    page,
  }) => {
    await openStudio(page)
    await swatch(page).focus()
    await page.keyboard.press("Enter")
    await expect(picker(page)).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(picker(page)).toHaveCount(0)
    await expect(swatch(page)).toBeFocused()

    await swatch(page).click()
    await expect(undo(page)).toBeDisabled()
    await stroke(page)
    await expect(picker(page)).toHaveCount(0)
    await expect(undo(page)).toBeEnabled()
  })

  test("Escape closes it before the brush editor, wherever the focus is", async ({
    page,
  }) => {
    await openStudio(page)
    const editor = await openBrushEditor(page)
    const tab = editor.getByRole("tab", { name: "Shape" })
    for (const focus of [
      () => tab.focus(),
      () => hexField(page).focus(),
      () => page.evaluate(() => (document.activeElement as HTMLElement).blur()),
    ]) {
      await swatch(page).click()
      await expect(picker(page)).toBeVisible()
      await focus()
      await page.keyboard.press("Escape")
      await expect(picker(page)).toHaveCount(0)
      await expect(editor).toBeVisible()
    }
    // The eyedropper goes before either, and brings the picker back.
    await swatch(page).click()
    await picker(page).getByRole("button", { name: "Eyedropper" }).click()
    await expect(picker(page)).toBeHidden()
    await tab.focus()
    await page.keyboard.press("Escape")
    await expect(picker(page)).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(picker(page)).toHaveCount(0)
    await expect(editor).toBeVisible()

    await page.keyboard.press("Escape")
    await expect(editor).toHaveCount(0)
  })

  test("it and the brush card give way to each other", async ({ page }) => {
    await openPicker(page)
    await openBrushCard(page)
    await expect(picker(page)).toHaveCount(0)
    await swatch(page).click()
    await expect(picker(page)).toBeVisible()
    await expect(brushCard(page)).toHaveCount(0)
  })

  test("hex applies as soon as it is a colour, and says so until it is", async ({
    page,
  }) => {
    await openPicker(page)
    const hex = hexField(page)
    await hex.fill("#3d7ac2")
    expect(await currentColour(page)).toBe("#3d7ac2")
    await expect(swatch(page)).toHaveCSS(
      "background-color",
      "rgb(61, 122, 194)"
    )
    await hex.press("Enter")
    await expect(hex).toHaveValue("3D7AC2")

    const wheel = picker(page).locator("canvas")
    await pickerBox(page)
    const at = await wheel.boundingBox()
    await hex.fill("D95G2")
    await expect(hex).toHaveAttribute("aria-invalid", "true")
    await expect(picker(page).getByText("Not a colour")).toBeVisible()
    expect(await wheel.boundingBox()).toEqual(at)
    expect(await currentColour(page)).toBe("#3d7ac2")

    // Left, it goes back to the last good colour.
    await hex.blur()
    await expect(hex).toHaveValue("3D7AC2")
    await expect(picker(page).getByText("Not a colour")).toHaveCount(0)

    // Escape drops what is half typed first, and then closes the picker.
    await hex.fill("12")
    await page.keyboard.press("Escape")
    await expect(hex).toHaveValue("3D7AC2")
    await page.keyboard.press("Escape")
    await expect(picker(page)).toHaveCount(0)
  })

  test("the sliders are perceptual: lightness moves lightness and leaves hue alone", async ({
    page,
  }) => {
    await openPicker(page)
    const hex = hexField(page)
    await hex.fill("#3d7ac2")
    await hex.press("Enter")

    const hue = page.getByRole("slider", { name: "Hue" })
    const lightness = page.getByRole("slider", { name: "Lightness" })
    const hueBefore = await hue.getAttribute("aria-valuenow")

    await lightness.focus()
    for (let press = 0; press < 20; press++) await lightness.press("ArrowRight")

    // Lighter, and the same hue: an HSV picker would have swung the hue here.
    expect(await hue.getAttribute("aria-valuenow")).toBe(hueBefore)
    const lighter = (await currentColour(page))!
    expect(lighter).not.toBe("#3d7ac2")
    const luminance = (value: string) =>
      Number.parseInt(value.slice(1, 3), 16) +
      Number.parseInt(value.slice(3, 5), 16) +
      Number.parseInt(value.slice(5, 7), 16)
    expect(luminance(lighter)).toBeGreaterThan(luminance("#3d7ac2"))
  })

  test("Recent is what was painted with, newest first, in one row", async ({
    page,
  }) => {
    // Twelve were kept before there was one row of them.
    const kept = Array.from(
      { length: 12 },
      (_, index) => `#${(index + 1).toString(16).repeat(6)}`
    )
    await keep(page, { recent: kept })
    await openPicker(page)
    const shown = () =>
      recent(page).evaluateAll((all) =>
        all.map((each) => each.getAttribute("title"))
      )
    expect(await shown()).toEqual(kept.slice(0, 8))
    const tops = await recent(page).evaluateAll((all) =>
      all.map((each) => each.getBoundingClientRect().top)
    )
    expect(new Set(tops).size).toBe(1)

    // Chosen in the picker, a colour has not been painted with yet.
    await hexField(page).fill("#3d7ac2")
    await hexField(page).press("Enter")
    expect(await shown()).toEqual(kept.slice(0, 8))
    await stroke(page)
    await swatch(page).click()
    await expect(recent(page).first()).toHaveAttribute("title", "#3d7ac2")

    await page.reload()
    await swatch(page).click()
    await expect(recent(page).first()).toHaveAttribute("title", "#3d7ac2")
    expect(await shown()).toEqual(["#3d7ac2", ...kept.slice(0, 7)])
    // The ones out of sight are still there.
    expect(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("velura.palettes")!).recent
      )
    ).toHaveLength(12)

    // Clicking one makes it the colour in the hand.
    await recent(page).nth(3).click()
    expect(await currentColour(page)).toBe(kept[2])
  })

  test("palettes from before are there, and are added to and trimmed", async ({
    page,
  }) => {
    await keep(page, {
      palettes: [
        { id: "dusk", name: "Dusk", colors: ["#2e2a3b", "#5b4e6e"] },
        { id: "sumi", name: "Sumi", colors: ["#1e1c19"] },
      ],
    })
    await openPicker(page)
    const dusk = page.getByTestId("palette-Dusk")
    await expect(page.getByTestId("palette-Sumi")).toBeVisible()
    await expect(dusk.getByTitle("#2e2a3b")).toBeVisible()

    await hexField(page).fill("#c08a4d")
    const add = dusk.getByRole("button", { name: "Add current colour to Dusk" })
    await add.hover()
    await expect(page.getByRole("tooltip")).toHaveText("Add current colour")
    await add.click()
    await expect(dusk.getByTitle("#c08a4d")).toBeVisible()

    // Clicking a saved swatch makes it the colour in the hand.
    await dusk.getByTitle("#5b4e6e").click()
    expect(await currentColour(page)).toBe("#5b4e6e")

    // The remove badge belongs to the swatch and appears when it is reached
    // for, so the pointer has to be on the swatch first.
    const remove = dusk.getByRole("button", { name: "Remove #c08a4d" })
    await expect(remove).toHaveCSS("opacity", "0")
    await dusk.getByTitle("#c08a4d").hover()
    await expect(remove).toHaveCSS("opacity", "1")
    await remove.click()
    await expect(dusk.getByTitle("#c08a4d")).toHaveCount(0)

    await page.getByRole("button", { name: "Palette options for Sumi" }).click()
    await page.getByRole("menuitem", { name: "Delete palette…" }).click()
    await page.getByRole("button", { name: "Delete palette" }).click()
    await expect(page.getByTestId("palette-Sumi")).toHaveCount(0)
    await page.reload()
    await swatch(page).click()
    await expect(
      dusk.getByRole("button", { name: /^Dusk colour/ })
    ).toHaveCount(2)
    await expect(page.getByTestId("palette-Sumi")).toHaveCount(0)
  })

  test("a new palette starts from the current colour with its name open for typing", async ({
    page,
  }) => {
    await openPicker(page)
    await hexField(page).fill("#3d7ac2")
    await page.getByRole("button", { name: "New palette" }).click()
    const name = page.getByRole("textbox", { name: "Palette name" })
    await expect(name).toBeFocused()
    // Typed over what it was called.
    await page.keyboard.type("Autumn study")
    await page.keyboard.press("Enter")
    const palette = page.getByTestId("palette-Autumn study")
    await expect(palette.getByTitle("#3d7ac2")).toBeVisible()

    await page.reload()
    await swatch(page).click()
    await expect(palette.getByTitle("#3d7ac2")).toBeVisible()
  })

  test("empty, Recent and Palettes say how they fill", async ({ page }) => {
    await openPicker(page)
    await expect(
      picker(page).getByText("Colours you paint with collect here.")
    ).toBeVisible()
    await expect(
      picker(page).getByText(
        "No palettes yet. Start one from the colour you are on."
      )
    ).toBeVisible()
  })

  test("with more palettes than fit, only their list scrolls", async ({
    page,
  }) => {
    await keep(page, {
      palettes: Array.from({ length: 9 }, (_, index) => ({
        id: `p${index}`,
        name: `Palette ${index + 1}`,
        colors: ["#2e2a3b", "#5b4e6e"],
      })),
    })
    await openPicker(page)
    const box = await pickerBox(page)
    expect(box.y).toBeGreaterThanOrEqual(28)
    const wheel = picker(page).locator("canvas")
    const at = await wheel.boundingBox()
    const last = page.getByRole("button", { name: "Rename Palette 9" })
    await expect(last).not.toBeInViewport()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport()
    expect(await wheel.boundingBox()).toEqual(at)

    // A new one goes to the end, and is scrolled to.
    await page.getByTestId("palettes").evaluate((list) => (list.scrollTop = 0))
    await page.getByRole("button", { name: "New palette" }).click()
    await page.keyboard.type("Last")
    await page.keyboard.press("Enter")
    await expect(
      page.getByRole("button", { name: "Add current colour to Last" })
    ).toBeInViewport({ ratio: 1 })
    expect(await wheel.boundingBox()).toEqual(at)
  })

  test("the knobs stay inside their tracks", async ({ page }) => {
    await openPicker(page)
    await pickerBox(page)
    const wheel = (await picker(page).locator("canvas").boundingBox())!
    const knob = page.getByRole("slider", { name: "Hue" })
    const centre = (box: { x: number; y: number; width: number }) => ({
      x: box.x + box.width / 2,
      y: box.y + box.width / 2,
    })
    const middle = centre(wheel)
    // Dragged past the rim, right and down.
    await page.mouse.move(middle.x, middle.y)
    await page.mouse.down()
    await page.mouse.move(middle.x + 300, middle.y + 300, { steps: 4 })
    await page.mouse.up()
    await expect(knob).toHaveAttribute("aria-valuetext", /saturation 100%/)
    const box = (await knob.boundingBox())!
    const at = centre(box)
    const out = Math.hypot(at.x - middle.x, at.y - middle.y) + box.width / 2
    expect(out).toBeLessThanOrEqual(wheel.width / 2 + 0.5)

    const lightness = page.getByRole("slider", { name: "Lightness" })
    const row = (await hexField(page).locator("xpath=../..").boundingBox())!
    for (const [key, side] of [
      ["Home", "left"],
      ["End", "right"],
    ] as const) {
      await lightness.press(key)
      const end = (await lightness.boundingBox())!
      if (side === "left") expect(end.x).toBeCloseTo(row.x, 0)
      else expect(end.x + end.width).toBeCloseTo(row.x + row.width, 0)
    }
  })

  test("a palette can be renamed without a mouse", async ({ page }) => {
    await openPicker(page)
    await page.getByRole("button", { name: "New palette" }).click()
    const name = page.getByRole("textbox", { name: "Palette name" })
    await name.fill("Dusk")
    await name.press("Enter")

    // Back to a button, and reachable by keyboard: focus it and type.
    const rename = page.getByRole("button", { name: "Rename Dusk" })
    await rename.focus()
    await rename.press("Enter")
    const again = page.getByRole("textbox", { name: "Palette name" })
    await expect(again).toBeFocused()
    await again.fill("Dawn")
    await again.press("Enter")
    await expect(
      page.getByRole("button", { name: "Rename Dawn" })
    ).toBeVisible()
  })

  test("the wheel picks hue by angle and saturation by reach, by pointer and by key", async ({
    page,
  }) => {
    await openPicker(page)
    const wheel = page.getByRole("slider", { name: "Hue" })
    const disc = page.getByTestId("colour-panel").locator("canvas")
    await pickerBox(page)
    const box = (await disc.boundingBox())!
    const at = (angle: number, reach: number) => ({
      x: box.x + box.width / 2 + (box.width / 2) * reach * Math.cos(angle),
      y: box.y + box.height / 2 - (box.height / 2) * reach * Math.sin(angle),
    })

    // Straight up on the rim: hue 90°, as full as that hue goes.
    const top = at(Math.PI / 2, 0.98)
    await page.mouse.click(top.x, top.y)
    const hue = async () => Number(await wheel.getAttribute("aria-valuenow"))
    await expect.poll(hue).toBeGreaterThanOrEqual(88)
    expect(await hue()).toBeLessThanOrEqual(92)
    await expect(wheel).toHaveAttribute("aria-valuetext", /saturation 100%/)

    // The centre is grey whatever the hue.
    const centre = at(0, 0)
    await page.mouse.click(centre.x, centre.y)
    await expect(wheel).toHaveAttribute("aria-valuetext", /saturation 0%/)

    // The keyboard turns the hue and reaches out from the centre.
    const before = await hue()
    await wheel.focus()
    await wheel.press("Shift+ArrowRight")
    await wheel.press("Shift+ArrowUp")
    await expect(wheel).toHaveAttribute("aria-valuetext", /saturation 10%/)
    expect(await hue()).toBe((before + 10) % 360)
  })
})
