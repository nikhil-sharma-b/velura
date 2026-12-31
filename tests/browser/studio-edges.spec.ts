import { expect, test, type Locator, type Page } from "@playwright/test"
import { PNG } from "pngjs"

import { brushCard, brushDot } from "./studio-test"

/**
 * The studio's tools live in its four edges: out of sight until the pen rests
 * by one, gone the moment a stroke starts, and pinned open by choice.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

type Side = "top" | "right" | "bottom" | "left"

const edge = (page: Page, side: Side) => page.getByTestId(`edge-${side}`)

/**
 * What of an edge fades: the top one keeps the Drying paused pill up, so it is
 * its parts that do.
 */
const faded = (page: Page, side: Side) =>
  side === "top"
    ? edge(page, side).locator("[data-fades]").first()
    : edge(page, side)

/** The middle of each edge's strip, and a spot nowhere near any of them. */
const STRIP: Record<Side, [number, number]> = {
  top: [720, 8],
  right: [VIEW.width - 8, 200],
  bottom: [400, VIEW.height - 8],
  left: [8, 200],
}
const MIDDLE = [720, 450] as const

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(...MIDDLE)
}

const shown = (locator: Locator) =>
  expect(locator).toHaveAttribute("data-shown", "true")
const hidden = (locator: Locator) =>
  expect(locator).not.toHaveAttribute("data-shown", "true")

for (const side of ["top", "right", "bottom", "left"] as const)
  test(`resting by the ${side} edge reveals that edge alone`, async ({
    page,
  }) => {
    await openStudio(page)
    for (const other of ["top", "right", "bottom", "left"] as const) {
      await hidden(edge(page, other))
      await expect(faded(page, other)).toHaveCSS("opacity", "0")
    }

    await page.mouse.move(...STRIP[side])
    await page.waitForTimeout(150)
    await hidden(edge(page, side))
    await shown(edge(page, side))
    await expect(faded(page, side)).toHaveCSS("opacity", "1")
    for (const other of ["top", "right", "bottom", "left"] as const)
      if (other !== side) await hidden(edge(page, other))

    await page.mouse.move(...MIDDLE, { steps: 4 })
    await hidden(edge(page, side))
    await expect(faded(page, side)).toHaveCSS("opacity", "0")
  })

test("with the rulers showing, resting on one reveals the edge it lies along", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("Shift+R")
  await expect(page.getByTestId("ruler-top")).toBeVisible()
  const points: Partial<Record<Side, [number, number][]>> = {
    left: [STRIP.left, [40, 200]],
    top: [STRIP.top, [720, 40]],
  }
  for (const side of ["left", "top"] as const)
    // On the ruler itself, and in the strip there is past it.
    for (const point of points[side]!) {
      await page.mouse.move(...point)
      await shown(edge(page, side))
      await page.mouse.move(...MIDDLE, { steps: 4 })
      await hidden(edge(page, side))
    }
})

/** A stroke straight through `points`, left down unless `lift`. */
async function drag(page: Page, points: [number, number][], lift = true) {
  await page.mouse.move(...points[0])
  await page.mouse.down()
  for (const point of points.slice(1))
    await page.mouse.move(...point, { steps: 8 })
  if (lift) await page.mouse.up()
}

/** Whether a stroke has landed: the button reads the same out of sight. */
const undo = (page: Page) =>
  page.getByRole("button", { name: "Undo", includeHidden: true })

/** Sends the canvas a pointer no mouse can be: a pen, or a finger. */
const point = (
  page: Page,
  type: string,
  pointerType: "pen" | "touch",
  [x, y]: readonly [number, number],
  buttons = 0
) =>
  page
    .getByRole("img", { name: "Drawing canvas" })
    .evaluate(
      (canvas, init) =>
        canvas.dispatchEvent(new PointerEvent(init.type, init)) && undefined,
      {
        type,
        pointerType,
        clientX: x,
        clientY: y,
        buttons,
        button: type === "pointermove" ? -1 : 0,
        pressure: buttons ? 0.5 : 0,
        pointerId: 41,
        isPrimary: true,
        bubbles: true,
        cancelable: true,
      }
    )

test("a pen hovering by an edge reveals it", async ({ page }) => {
  await openStudio(page)
  await point(page, "pointermove", "pen", STRIP.left)
  await shown(edge(page, "left"))
})

test("passing by an edge reveals nothing", async ({ page }) => {
  await openStudio(page)
  await page.mouse.move(...STRIP.left)
  await page.waitForTimeout(200)
  await page.mouse.move(...MIDDLE)
  await page.waitForTimeout(500)
  await hidden(edge(page, "left"))
})

test("a stroke hides the tools at once, and one on the veil paints", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(...STRIP.left)
  await shown(edge(page, "left"))
  const [brush, eraser] = await Promise.all(
    ["Brush tool", "Eraser tool"].map(
      async (name) => (await page.getByRole("button", { name }).boundingBox())!
    )
  )
  await expect(undo(page)).toBeDisabled()

  // Over the veil, beside the tools and well inside what it covers.
  await drag(
    page,
    [
      [130, brush.y],
      [130, eraser.y],
    ],
    false
  )
  await hidden(edge(page, "left"))
  // Out of the stroke's way in a blink, where they stand.
  const going = await edge(page, "left").evaluate((left) => {
    const style = getComputedStyle(left)
    return [style.transitionDuration, style.transitionDelay]
  })
  expect(going).toEqual(["0.1s, 0s, 0s", "0s, 0.1s, 0.1s"])
  await expect(edge(page, "left")).toHaveCSS("opacity", "0")
  await page.mouse.up()
  await expect(undo(page)).toBeEnabled()
})

test("an edge's paper spreads in and its tools slide, and with reduced motion they only fade", async ({
  page,
}) => {
  await openStudio(page)
  const veil = page.locator(".edge-veil").first()
  const tools = edge(page, "left")
  await expect(veil).toHaveCSS("scale", "0.6 1")
  await expect(tools).toHaveCSS("translate", "-8px")
  await page.mouse.move(...STRIP.left)
  await shown(tools)
  await expect(veil).toHaveCSS("scale", "1")
  await expect(tools).toHaveCSS("translate", "0px")

  await page.mouse.move(...MIDDLE, { steps: 4 })
  await hidden(tools)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(tools).toHaveCSS("opacity", "0")
  await expect(veil).toHaveCSS("scale", "1")
  await expect(tools).toHaveCSS("translate", "0px")
})

test("only the icons take the pointer", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("`")
  await shown(edge(page, "left"))
  const hit = (x: number, y: number) =>
    page.evaluate(
      ([x, y]) => {
        const element = document.elementFromPoint(x, y)
        return (
          element?.closest("button")?.getAttribute("aria-label") ??
          element?.getAttribute("aria-label")
        )
      },
      [x, y] as const
    )
  const brush = (await page
    .getByRole("button", { name: "Brush tool" })
    .boundingBox())!
  const middle = brush.x + brush.width / 2
  expect(await hit(middle, brush.y + brush.height / 2)).toBe("Brush tool")
  expect(await hit(middle + 60, brush.y + brush.height / 2)).toBe(
    "Drawing canvas"
  )
  expect(await hit(middle, brush.y - 100)).toBe("Drawing canvas")
  // Out of sight, not even they do.
  await page.keyboard.press("`")
  await hidden(edge(page, "left"))
  expect(await hit(middle, brush.y + brush.height / 2)).toBe("Drawing canvas")
})

test("a stroke that runs to the edge reveals nothing", async ({ page }) => {
  await openStudio(page)
  await drag(page, [[400, 200], STRIP.left], false)
  await page.waitForTimeout(600)
  await hidden(edge(page, "left"))
  // Nor once it ends there: the edge was the stroke's, not asked for.
  await page.mouse.up()
  await page.mouse.move(STRIP.left[0] + 2, STRIP.left[1])
  await page.waitForTimeout(600)
  await hidden(edge(page, "left"))
  // Left and come back to, it is asked for.
  await page.mouse.move(...MIDDLE)
  await page.mouse.move(...STRIP.left)
  await shown(edge(page, "left"))
})

test("a pinned edge stays, and is still pinned after a reload", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(...STRIP.bottom)
  await shown(edge(page, "bottom"))
  const pin = page.getByRole("button", { name: "Pin tools on the bottom edge" })
  await expect(pin.locator("svg")).toHaveCSS("fill", "rgb(30, 28, 25)")
  await pin.hover()
  await expect(page.getByRole("tooltip")).toHaveText("Pin tools")
  await pin.click()
  const unpin = page.getByRole("button", {
    name: "Unpin tools on the bottom edge",
  })
  await expect(unpin.locator("svg")).toHaveCSS("fill", "rgb(217, 84, 43)")

  await drag(page, [MIDDLE as [number, number], [800, 500]])
  await shown(edge(page, "bottom"))
  await hidden(edge(page, "left"))

  await page.reload()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await shown(edge(page, "bottom"))
  for (const other of ["top", "right", "left"] as const)
    await hidden(edge(page, other))

  await unpin.click()
  // Under the pointer still, so it goes when the pointer does.
  await shown(edge(page, "bottom"))
  await page.mouse.move(...MIDDLE)
  await hidden(edge(page, "bottom"))
})

test("backtick shows every edge, and hides them all, pinned ones too", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(...STRIP.left)
  await page.getByRole("button", { name: "Pin tools on the left edge" }).click()
  await page.mouse.move(...MIDDLE)
  const all = ["top", "right", "bottom", "left"] as const

  await page.keyboard.press("`")
  for (const side of all) await shown(edge(page, side))
  // They wait for the hand to come to them.
  await page.mouse.move(700, 400)
  for (const side of all) await shown(edge(page, side))
  await page.keyboard.press("`")
  for (const side of all) await hidden(edge(page, side))
  // Put away, not unpinned.
  await page.keyboard.press("`")
  for (const side of all) await shown(edge(page, side))
  await drag(page, [MIDDLE as [number, number], [800, 500]])
  for (const side of all)
    await (side === "left" ? shown : hidden)(edge(page, side))
})

test("focusing a control reveals its edge, and Tab moves on out of it", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("Tab")
  const pin = page.getByRole("button", { name: "Pin tools on the left edge" })
  await expect(pin).toBeFocused()
  await shown(edge(page, "left"))
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Brush tool" })).toBeFocused()
  await shown(edge(page, "left"))
  await hidden(edge(page, "right"))

  await page.getByRole("button", { name: "Eyedropper" }).focus()
  await page.keyboard.press("Tab")
  await shown(edge(page, "right"))
  await hidden(edge(page, "left"))
})

test("a popover opened by key keeps its edge until it closes", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("Tab")
  const size = brushDot(page)
  await size.focus()
  await shown(edge(page, "bottom"))
  await page.keyboard.press("Enter")
  await expect(brushCard(page)).toBeVisible()
  await shown(edge(page, "bottom"))
  await page.keyboard.press("Escape")
  await expect(size).toBeFocused()
  await shown(edge(page, "bottom"))
})

test("a finger held by an edge reveals it and leaves no mark; a tap paints", async ({
  page,
}) => {
  await openStudio(page)
  const at = [12, 300] as const
  await point(page, "pointerdown", "touch", at, 1)
  await shown(edge(page, "left"))
  await point(page, "pointerup", "touch", at)
  // It stays for the finger to come back to.
  await shown(edge(page, "left"))
  await expect(undo(page)).toBeDisabled()

  // Inside the sheet, whose edge is 29 px in from the window's.
  const onSheet = [720, 22] as const
  await point(page, "pointerdown", "touch", onSheet, 1)
  await hidden(edge(page, "left"))
  await point(page, "pointerup", "touch", onSheet)
  await expect(undo(page)).toBeEnabled()
  await hidden(edge(page, "top"))
})

test("nothing an edge does moves the canvas", async ({ page }) => {
  await openStudio(page)
  const canvas = page.getByRole("img", { name: "Drawing canvas" })
  // By its label, which is still there to read under the layers.
  const zoom = page.getByLabel("Zoom level")
  const whole = { x: 0, y: 0, width: VIEW.width, height: VIEW.height }
  const before = await zoom.inputValue()
  const unmoved = async () => {
    expect(await canvas.boundingBox()).toEqual(whole)
    expect(await zoom.inputValue()).toBe(before)
  }
  await page.keyboard.press("`")
  await shown(edge(page, "right"))
  await unmoved()
  await page
    .getByRole("button", { name: "Pin tools on the right edge" })
    .click()
  await unmoved()
  await page.getByRole("button", { name: "Show layers" }).click()
  await expect(page.getByRole("region", { name: "Layers" })).toBeVisible()
  await unmoved()
  await page.keyboard.press("`")
  await unmoved()
})

test("the tool in the hand has a soft disc behind it", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("`")
  const brush = page.getByRole("button", { name: "Brush tool" })
  const eraser = page.getByRole("button", { name: "Eraser tool" })
  const disc = (tool: Locator) =>
    tool.locator("[data-fill]").evaluate((fill) => {
      const { width, height } = fill.getBoundingClientRect()
      const paint = document.createElement("canvas").getContext("2d")!
      paint.fillStyle = getComputedStyle(fill).backgroundColor
      paint.fillRect(0, 0, 1, 1)
      const alpha = paint.getImageData(0, 0, 1, 1).data[3]
      return { width, height, alpha: Math.round((alpha / 255) * 100) }
    })
  await expect
    .poll(() => disc(brush))
    .toEqual({ width: 36, height: 36, alpha: 8 })
  await expect.poll(async () => (await disc(eraser)).alpha).toBe(0)
  await page.keyboard.press("e")
  await expect.poll(async () => (await disc(eraser)).alpha).toBe(8)
  await expect.poll(async () => (await disc(brush)).alpha).toBe(0)
})

test("the eyedropper takes one colour and leaves no mark", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("`")
  const colour = page.getByRole("button", { name: "Colour", exact: true })
  await page.getByRole("button", { name: "Paint with #d9542b" }).click()
  await expect(colour).toHaveCSS("background-color", "rgb(217, 84, 43)")
  const eyedropper = page.getByRole("button", { name: "Eyedropper" })
  await eyedropper.click()
  await expect(eyedropper).toHaveAttribute("aria-pressed", "true")
  // Bare white paper.
  await page.mouse.click(...MIDDLE)
  await expect(colour).toHaveCSS("background-color", "rgb(255, 255, 255)")
  await expect(eyedropper).toHaveAttribute("aria-pressed", "false")
  await expect(undo(page)).toBeDisabled()
  // The next press paints again.
  await drag(page, [MIDDLE as [number, number], [800, 500]])
  await expect(undo(page)).toBeEnabled()
})

test("what is on the keys alone has no button, and still runs", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("`")
  await page.getByRole("button", { name: "Select", exact: true }).click()
  await expect(
    page.getByRole("radio", { name: "Lasso", exact: true })
  ).toBeChecked()
  for (const name of [
    /^Zoom (in|out)/,
    /^Rotate/,
    /^Flip canvas/,
    /^Reset view/,
    /^Move selection outline/,
  ])
    await expect(page.getByRole("button", { name })).toHaveCount(0)

  const zoom = page.getByRole("textbox", { name: "Zoom level" })
  const before = Number(await zoom.inputValue())
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByRole("combobox", { name: "Search commands" }).fill("Zoom in")
  await page.keyboard.press("Enter")
  await expect
    .poll(async () => Number(await zoom.inputValue()))
    .toBeGreaterThan(before)
})

test("the studio opens as an empty sheet", async ({ page }) => {
  await openStudio(page)
  for (const side of ["left", "top", "right", "bottom"] as const)
    await hidden(edge(page, side))
  const { data } = PNG.sync.read(
    await page.getByRole("img", { name: "Drawing canvas" }).screenshot()
  )
  let coloured = 0
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i], data[i + 1], data[i + 2]]
    if (Math.max(...rgb) - Math.min(...rgb) > 30) coloured++
  }
  expect(coloured).toBe(0)
})

test("a tool's settings come up in its bar, which stays under the pointer", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("m")
  const wand = page.getByRole("radio", { name: "Magic wand" })
  const before = await wand.boundingBox()
  await wand.click()
  await expect(page.getByRole("button", { name: /^Tolerance/ })).toBeVisible()
  expect(await wand.boundingBox()).toEqual(before)
})

/** Holds a finger still in the left strip until the tools come, then lifts. */
async function holdByLeftEdge(page: Page) {
  const at = [12, 300] as const
  await point(page, "pointerdown", "touch", at, 1)
  await shown(edge(page, "left"))
  await point(page, "pointerup", "touch", at)
}

test("a finger held by an edge leaves a selection as it was", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.press("m")
  // Feathering is there to do for as long as there is a selection.
  const feather = page.getByRole("button", { name: /^Feather/ })
  await expect(feather).toBeEnabled()
  await holdByLeftEdge(page)
  await page.waitForTimeout(300)
  await expect(feather).toBeEnabled()
})

test("a finger held by an edge leaves an unfinished path as it was", async ({
  page,
}) => {
  await openStudio(page)
  await page.mouse.move(...STRIP.right)
  await page.getByRole("button", { name: "Show layers" }).click()
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.keyboard.press("p")
  await page.mouse.click(600, 400)
  await page.mouse.click(700, 450)
  const last = page.getByTestId("pen-current")
  await expect(last).toHaveAttribute("d", /\S/)
  await holdByLeftEdge(page)
  await page.waitForTimeout(300)
  await expect(last).toHaveAttribute("d", /\S/)
})

test("a finger that moves off from an edge paints from where it landed", async ({
  page,
}) => {
  await openStudio(page)
  // On the sheet, but in the top strip.
  await point(page, "pointerdown", "touch", [600, 22], 1)
  for (let y = 30; y <= 200; y += 10)
    await point(page, "pointermove", "touch", [600, y], 1)
  await point(page, "pointerup", "touch", [600, 200])
  await expect(undo(page)).toBeEnabled()
  await hidden(edge(page, "top"))
  await expect
    .poll(async () => {
      const { data, width } = PNG.sync.read(await page.screenshot())
      return data[(width * 26 + 600) * 4]
    })
    .toBeLessThan(245)
})

test("another tool puts the eyedropper down for good", async ({ page }) => {
  await openStudio(page)
  await page.keyboard.press("`")
  const eyedropper = page.getByRole("button", { name: "Eyedropper" })
  await eyedropper.click()
  await expect(eyedropper).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("e")
  await expect(eyedropper).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press("b")
  await expect(
    page.getByRole("button", { name: "Brush tool" })
  ).toHaveAttribute("aria-pressed", "true")
  await drag(page, [MIDDLE as [number, number], [800, 500]])
  await expect(undo(page)).toBeEnabled()
})

test("Select never takes up Move selection outline, which has no button", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("`")
  await page.keyboard.press("m")
  await page.keyboard.press("Shift+V")
  await page.keyboard.press("b")
  await page.getByRole("button", { name: "Select", exact: true }).click()
  await expect(
    page.getByRole("radio", { name: "Rectangle selection" })
  ).toBeChecked()
})

test("a pen lifted away after a stroke that ended by an edge can come back to it", async ({
  page,
}) => {
  await openStudio(page)
  await drag(page, [[400, 200], STRIP.left])
  await page.evaluate(() =>
    document.documentElement.dispatchEvent(new PointerEvent("pointerleave"))
  )
  await page.mouse.move(STRIP.left[0] + 1, STRIP.left[1])
  await shown(edge(page, "left"))
})

test("Tab reveals nothing until the stroke is over", async ({ page }) => {
  await openStudio(page)
  await drag(page, [MIDDLE as [number, number], [800, 500]], false)
  await page.keyboard.press("Tab")
  await page.waitForTimeout(200)
  for (const side of ["left", "top", "right", "bottom"] as const)
    await hidden(edge(page, side))
  await page.mouse.up()
  // The focus is there, so now it is shown where.
  await shown(edge(page, "left"))
})

test("an edge the keyboard revealed goes at once too when a stroke starts", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("Tab")
  await shown(edge(page, "left"))
  await drag(page, [MIDDLE as [number, number], [800, 500]], false)
  await hidden(edge(page, "left"))
  await expect(edge(page, "left")).toHaveAttribute("data-cut", "true")
  await page.mouse.up()
})

test("no key works a control that has gone out of sight", async ({ page }) => {
  await openStudio(page)
  for (const y of [400, 500])
    await drag(page, [
      [600, y],
      [800, y],
    ])
  await page.mouse.move(...STRIP.top)
  await undo(page).click()
  await page.mouse.move(...MIDDLE)
  await hidden(edge(page, "top"))
  await page.keyboard.press("Enter")
  await page.waitForTimeout(200)
  await expect(undo(page)).toBeEnabled()
})
