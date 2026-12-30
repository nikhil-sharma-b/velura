import type { Locator, Page } from "@playwright/test"

import { expect, hideLayers, showLayers, test } from "./studio-test"

/**
 * The bar at the top of the painting on a vector layer, what it opens, and
 * what its tools draw over the painting (8a to 8e, 24d to 24l).
 */

test.use({ viewport: { width: 1440, height: 900 } })

const TOOLS = [
  "Object selection",
  "Rectangle",
  "Ellipse",
  "Line",
  "Polygon",
  "Pen",
  "Node",
  "Vector brush",
] as const

const bar = (page: Page) =>
  page.getByRole("toolbar", { name: "Vector", exact: true })
const tool = (page: Page, name: (typeof TOOLS)[number]) =>
  bar(page).getByRole("radio", { name, exact: true })
// By attribute, as an open panel hides the bar from what goes by role.
const chip = (page: Page, name: "Fill" | "Outline") =>
  page.locator(`[data-studio-bar] button[aria-label^="${name}: "]`)
const widthField = (page: Page) =>
  page.locator("[data-studio-bar] button", { hasText: /^Width/ })
const typeField = (page: Page) =>
  page.locator('[data-studio-bar] button[aria-label^="Node type"]')
const panel = (page: Page) =>
  page.getByRole("dialog", { name: "Fill and outline" })
const tip = (page: Page) => bar(page).getByTestId("bar-tip")

async function openVectorLayer(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await showLayers(page)
  await page
    .getByRole("region", { name: "Layers" })
    .getByRole("button", { name: "Add vector layer" })
    .click()
  await hideLayers(page)
  await expect(bar(page)).toBeVisible()
}

type Spot = readonly [x: number, y: number]

async function drag(page: Page, from: Spot, to: Spot, lift = true) {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 8 })
  if (lift) await page.mouse.up()
}

/** How wide the dashed box is, by its corners. */
const across = (box: Locator) =>
  box.evaluate((el) => {
    const { points } = el as unknown as SVGPolygonElement
    return points.length ? points[1].x - points[0].x : 0
  })

/** The style panel where 8c draws it, once it has slid in. */
const expectPanelInPlace = (page: Page) =>
  expect
    .poll(async () => {
      const box = await panel(page).boundingBox()
      return box && [box.x, box.y, box.width].map(Math.round)
    })
    .toEqual([600, 82, 280])

/** An open path of cusps, still selected with the node tool in the hand. */
async function drawPath(page: Page, spots: readonly Spot[]) {
  await tool(page, "Pen").click()
  for (const spot of spots) await page.mouse.click(...spot)
  await page.keyboard.press("Enter")
  await tool(page, "Node").click()
}

const PATH: readonly [Spot, Spot, Spot] = [
  [500, 400],
  [700, 300],
  [900, 400],
]

for (const width of [1440, 1280])
  test(`every vector tool has the same bar in the same place at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openVectorLayer(page)
    // Signed out, the top edge says too much to share a 1280 window with the
    // bar, which stands below it there (40k).
    const y = width === 1440 ? 28 : 76
    await expect(bar(page).getByRole("radio")).toHaveCount(TOOLS.length)
    const names = await bar(page)
      .getByRole("radio")
      .evaluateAll((all) => all.map((one) => one.getAttribute("aria-label")))
    expect(names).toEqual([...TOOLS])
    for (const name of TOOLS) {
      await tool(page, name).click()
      await expect(tool(page, name)).toBeChecked()
      await expect(bar(page).getByRole("radio", { checked: true })).toHaveCount(
        1
      )
      expect(await bar(page).boundingBox(), name).toEqual({
        x: (width - 636) / 2,
        y,
        width: 636,
        height: 46,
      })
      // Nothing it holds is pushed out of it.
      expect(
        await bar(page).evaluate((el) => el.scrollWidth - el.clientWidth),
        name
      ).toBeLessThanOrEqual(0)
    }
  })

test("the tools are one Tab stop, moved through by the arrow keys", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Object selection").focus()
  await page.keyboard.press("ArrowRight")
  await expect(tool(page, "Rectangle")).toBeFocused()
  await expect(page.getByRole("tooltip")).toHaveText(/^Rectangle\s*U$/)
  await page.keyboard.press("Enter")
  await expect(tool(page, "Rectangle")).toBeChecked()
  await page.keyboard.press("Tab")
  await expect(chip(page, "Fill")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(chip(page, "Outline")).toBeFocused()
})

test("the style panel is gone through by Tab, a choice being one stop", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  await drag(page, [500, 300], [700, 420])
  await tool(page, "Object selection").click()
  await page.mouse.click(600, 360)
  await chip(page, "Outline").focus()
  await page.keyboard.press("Enter")
  await panel(page).getByRole("switch", { name: "Outline" }).click()
  await panel(page).getByLabel("Fill colour").focus()
  const styles = panel(page)
  for (const stop of [
    styles.getByRole("switch", { name: "Fill" }),
    styles.getByLabel("Outline colour"),
    styles.getByRole("switch", { name: "Outline" }),
    styles.getByRole("textbox", { name: "Opacity" }),
    styles.getByRole("slider", { name: "Opacity" }),
    styles.getByRole("radio", { name: "Butt" }),
    styles.getByRole("radio", { name: "Miter" }),
    ...[
      "Align left",
      "Align centre",
      "Align right",
      "Align top",
      "Align middle",
      "Align bottom",
    ].map((name) => styles.getByRole("button", { name, exact: true })),
    styles.getByRole("button", { name: "Transform objects" }),
    styles.getByRole("button", { name: "Duplicate objects" }),
  ]) {
    await page.keyboard.press("Tab")
    await expect(stop).toBeFocused()
  }
  // ← and → pick within one, as the focus lands, while the key is still down.
  const round = styles.getByRole("radio", { name: "Round" }).first()
  await styles.getByRole("radio", { name: "Butt" }).focus()
  await page.keyboard.down("ArrowRight")
  await expect(round).toBeFocused()
  await page.keyboard.up("ArrowRight")
  await expect(round).toBeChecked()
  // One stop, so the ring goes round the whole control, not the one in it.
  await expect(
    styles.getByRole("radiogroup", { name: "Line ends" }).locator("..")
  ).toHaveCSS("outline-style", "solid")
  await expect(round).toHaveCSS("outline-style", "none")
})

test("the bar ends in what the tool's key does", async ({ page }) => {
  await openVectorLayer(page)
  // Nothing on the layer yet, and nothing in the hand to draw with.
  await tool(page, "Object selection").click()
  await expect(tip(page)).toHaveText(["Empty layer", /U\s*Draw/])
  for (const [name, text] of [
    ["Rectangle", /Square$/],
    ["Ellipse", /Circle$/],
    ["Line", /No snapping$/],
    ["Polygon", /Close$/],
    ["Pen", "Click start to close"],
    ["Node", /Multi-select$/],
  ] as const) {
    await tool(page, name).click()
    await expect(tip(page)).toHaveText([text])
  }
  await tool(page, "Vector brush").click()
  await expect(tip(page)).toHaveCount(0)
  await expect(bar(page)).toContainText(
    "Brush, colour and size from the bottom edge"
  )
  await expect(chip(page, "Fill")).toHaveCount(0)

  await tool(page, "Rectangle").click()
  await drag(page, [500, 300], [700, 400])
  await tool(page, "Object selection").click()
  await expect(tip(page)).toHaveText([/Click to add$/])
})

test("a rectangle or an ellipse is drawn in a dashed box, with its size by the pointer", async ({
  page,
}) => {
  await openVectorLayer(page)
  const box = page.getByTestId("draw-box")
  const size = page.getByTestId("draw-size")
  const scale = await page
    .getByRole("textbox", { name: "Zoom level" })
    .inputValue()
    .then((zoom) => parseFloat(zoom) / 100)
  for (const name of ["Rectangle", "Ellipse"] as const) {
    await tool(page, name).click()
    await expect(size).toBeHidden()
    await drag(page, [500, 300], [700, 420], false)
    await expect(size).toBeVisible()
    const [width, height] = (await size.innerText()).split(" × ").map(Number)
    // The zoom is written in whole percents, so this is as near as it says.
    expect(Math.abs(width - 200 / scale)).toBeLessThan(3)
    expect(Math.abs(height - 120 / scale)).toBeLessThan(3)
    // Half a pixel out on every side, so that its line is just outside.
    expect(await across(box)).toBeCloseTo(201, 1)
    const pill = (await size.boundingBox())!
    expect(pill.y).toBeCloseTo(432, 0)
    expect(pill.height).toBe(24)
    // It goes with the hand, and is gone once the shape is there.
    await page.mouse.move(600, 420)
    await expect.poll(() => across(box)).toBeCloseTo(101, 1)
    await page.mouse.up()
    await expect(size).toBeHidden()
    await expect(box).toHaveAttribute("points", "")
    await page.keyboard.press("ControlOrMeta+z")
  }
})

/** The middle of each square a path of marks is made of. */
const marksAt = (path: Locator) =>
  path.evaluate((el) =>
    [...(el.getAttribute("d") ?? "").matchAll(/M([\d.-]+),([\d.-]+)h5v5/g)].map(
      ([, x, y]) => [Number(x) + 2.5, Number(y) + 2.5]
    )
  )

/** The points a path of straight sides goes through, to the nearest pixel. */
const sidesOf = (path: Locator) =>
  path.evaluate((el) =>
    [...(el.getAttribute("d") ?? "").matchAll(/([\d.-]+),([\d.-]+)/g)].map(
      ([, x, y]) => [Math.round(Number(x)), Math.round(Number(y))]
    )
  )

test("a line shows where it starts, how long it is and at what angle", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Line").click()
  const size = page.getByTestId("draw-size")
  const start = page.getByTestId("line-start")
  const zoom = parseFloat(
    await page.getByRole("textbox", { name: "Zoom level" }).inputValue()
  )
  await drag(page, [500, 500], [866, 340], false)
  await expect(size).toHaveText(/^\d+ px · 24°$/)
  const length = parseFloat(await size.innerText())
  expect(Math.abs(length - 399.4 / (zoom / 100))).toBeLessThan(5)
  expect(await marksAt(start)).toEqual([[500, 500]])
  const pill = (await size.boundingBox())!
  expect(pill.y).toBeCloseTo(354, 0)
  expect(pill.x + pill.width / 2).toBeCloseTo(886, 0)
  // Below level it is a minus, and straight back is half a turn.
  await page.mouse.move(600, 600)
  await expect(size).toHaveText(/ px · -45°$/)
  await page.mouse.move(400, 500)
  await expect(size).toHaveText(/ px · 180°$/)
  await page.mouse.up()
  await expect(size).toBeHidden()
  await expect(start).toHaveAttribute("d", "")
})

/** The colour of the painting at a point of the page. */
async function paintAt(page: Page, [x, y]: Spot) {
  const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
  return page.evaluate(async (png) => {
    const image = new Image()
    image.src = `data:image/png;base64,${png}`
    await image.decode()
    const context = new OffscreenCanvas(1, 1).getContext("2d")!
    context.drawImage(image, 0, 0)
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }, shot.toString("base64"))
}

const CORNERS: readonly Spot[] = [
  [560, 500],
  [660, 350],
  [840, 400],
  [800, 550],
]

test("a polygon shows its corners, its sides so far, and what Enter closes", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Polygon").click()
  await chip(page, "Fill").click()
  await panel(page).getByLabel("Fill colour").fill("#9aa38e")
  await panel(page).getByRole("switch", { name: "Outline" }).click()
  await panel(page).getByLabel("Outline colour").fill("#c02000")
  await page.keyboard.press("Escape")

  const sides = bar(page).getByRole("status")
  const placed = page.getByTestId("polygon-placed")
  const current = page.getByTestId("polygon-current")
  const next = page.getByTestId("polygon-next")
  const closes = page.getByTestId("polygon-closes")
  // Two corners are not a shape, so there are no sides to count yet.
  for (const corner of CORNERS.slice(0, 2)) await page.mouse.click(...corner)
  await expect.poll(() => marksAt(current)).toEqual([[...CORNERS[1]]])
  await expect(sides).toHaveCount(0)
  await page.mouse.click(...CORNERS[2])
  await expect(sides).toHaveText(/^Sides\s*3$/)
  await page.mouse.click(...CORNERS[3])
  await expect(sides).toHaveText(/^Sides\s*4$/)
  await expect(tip(page)).toHaveText([/Close$/])

  await page.mouse.move(690, 600, { steps: 4 })
  expect(await marksAt(placed)).toEqual(CORNERS.slice(0, 3).map((c) => [...c]))
  expect(await marksAt(current)).toEqual([[...CORNERS[3]]])
  await expect.poll(() => sidesOf(next)).toEqual([[...CORNERS[3]], [690, 600]])
  await expect(next).toHaveCSS("stroke-dasharray", "2px, 4px")
  // The fill is that of the four corners, and the pointer is not a fifth. The
  // side that would close it has no outline until it does.
  const [fill, outline] = [
    [0x9a, 0xa3, 0x8e],
    [0xc0, 0x20, 0x00],
  ]
  expect(await paintAt(page, [700, 450])).toEqual(fill)
  expect(await paintAt(page, [750, 375])).toEqual(outline)
  const beyond = [740, 560] as const
  expect(await paintAt(page, beyond)).not.toEqual(fill)
  expect(await paintAt(page, [680, 524])).toEqual(fill)

  // The pointer gone from the painting, so is the dash to it.
  await page.mouse.move(720, 50)
  await expect(next).toHaveAttribute("d", "")

  // Over the first corner a click would close it, which is said there.
  await expect(closes).toBeHidden()
  await page.mouse.move(562, 502, { steps: 4 })
  await expect(closes).toBeVisible()
  expect(await marksAt(placed)).toHaveLength(2)
  await expect
    .poll(() => sidesOf(next))
    .toEqual([[...CORNERS[3]], [...CORNERS[0]]])
  await page.keyboard.press("Enter")
  await expect(sides).toHaveCount(0)
  await expect(closes).toBeHidden()
  await expect(current).toHaveAttribute("d", "")
  await page.mouse.move(690, 650)
  await expect.poll(() => paintAt(page, [680, 525])).toEqual(outline)
})

test("a polygon with no outline shows its first side, and the bar holds a long count", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Polygon").click()
  const sides = page.getByTestId("polygon-sides")
  for (const corner of CORNERS.slice(0, 2)) await page.mouse.click(...corner)
  await expect
    .poll(() => sidesOf(sides))
    .toEqual([[...CORNERS[0]], [...CORNERS[1]]])
  await page.keyboard.press("Escape")
  await expect(sides).toHaveAttribute("d", "")

  await chip(page, "Outline").click()
  await panel(page).getByRole("switch", { name: "Outline" }).click()
  await page.keyboard.press("Escape")
  await widthField(page).click()
  const width = page
    .getByRole("dialog", { name: "Outline width" })
    .getByRole("textbox", { name: "Width" })
  await width.fill("64")
  await width.press("Enter")
  await page.keyboard.press("Escape")
  for (let i = 0; i < 12; i++)
    await page.mouse.click(
      720 + 200 * Math.cos((i * Math.PI) / 6),
      450 + 200 * Math.sin((i * Math.PI) / 6)
    )
  await expect(bar(page).getByRole("status")).toHaveText(/12$/)
  await expect(sides).toHaveAttribute("d", "")
  expect(
    await bar(page).evaluate((el) => el.scrollWidth - el.clientWidth)
  ).toBeLessThanOrEqual(0)
  const end = (await tip(page).boundingBox())!
  const all = (await bar(page).boundingBox())!
  expect(end.x + end.width).toBeLessThan(all.x + all.width - 1)
})

/** Two objects that agree in nothing the bar sets but their outline's colour. */
async function selectUnlike(page: Page) {
  const styles = panel(page)
  const outline = styles.getByRole("switch", { name: "Outline" })
  await tool(page, "Rectangle").click()
  await chip(page, "Fill").click()
  await styles.getByLabel("Fill colour").fill("#9aa38e")
  await outline.click()
  await styles.getByLabel("Outline colour").fill("#1e1c19")
  await page.keyboard.press("Escape")
  await drag(page, [400, 500], [600, 620])

  await chip(page, "Fill").click()
  await styles.getByLabel("Fill colour").fill("#b8ae9c")
  await styles.getByRole("radio", { name: "Square" }).click()
  await styles.getByRole("radio", { name: "Bevel" }).click()
  const opacity = styles.getByRole("textbox", { name: "Opacity" })
  await opacity.fill("60")
  await opacity.press("Enter")
  await page.keyboard.press("Escape")
  await widthField(page).click()
  const width = page
    .getByRole("dialog", { name: "Outline width" })
    .getByRole("textbox", { name: "Width" })
  await width.fill("9")
  await width.press("Enter")
  await page.keyboard.press("Escape")
  await drag(page, [700, 500], [900, 620])

  await tool(page, "Object selection").click()
  await drag(page, [350, 480], [950, 680])
  await expect(chip(page, "Fill")).toHaveAttribute("aria-label", "Fill: mixed")
}

test("where several objects differ the bar and the panel say Mixed, and one change sets all", async ({
  page,
}) => {
  // Two shapes set up and then changed through the panel: most of a minute
  // where CI rasterizes the canvas in software.
  test.slow()
  await openVectorLayer(page)
  await selectUnlike(page)
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #1e1c19"
  )
  await expect(widthField(page)).toHaveText(/^Width\s*Mixed$/)

  await chip(page, "Fill").click()
  const styles = panel(page)
  const opacity = styles.getByRole("textbox", { name: "Opacity" })
  const slider = styles.getByRole("slider", { name: "Opacity" })
  const ends = styles.getByRole("radiogroup", { name: "Line ends" })
  const corners = styles.getByRole("radiogroup", { name: "Corners" })
  await expect(styles.getByText("Mixed", { exact: true })).toHaveCount(1)
  await expect(styles.locator("[data-mixed].rounded-full")).toHaveCount(1)
  await expect(opacity).toHaveValue("Mixed")
  await expect(slider).toHaveAttribute("aria-valuetext", "Mixed")
  for (const choice of [ends, corners])
    await expect(choice.getByRole("radio", { checked: true })).toHaveCount(0)

  await ends.getByRole("radio", { name: "Butt" }).click()
  await expect(ends.getByRole("radio", { name: "Butt" })).toBeChecked()
  await expect(corners.getByRole("radio", { checked: true })).toHaveCount(0)
  // A key goes on from what one of them has, not from nothing.
  await slider.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(opacity).toHaveValue(/^9[89]$/)
  await styles.getByLabel("Fill colour").fill("#5e6b73")
  await expect(chip(page, "Fill")).toHaveAttribute(
    "aria-label",
    "Fill: #5e6b73"
  )
  await expect(styles.getByText("Mixed", { exact: true })).toHaveCount(0)
  await page.keyboard.press("Escape")

  // Even the width one of them has already is a change.
  await widthField(page).click()
  const width = page
    .getByRole("dialog", { name: "Outline width" })
    .getByRole("textbox", { name: "Width" })
  await expect(width).toHaveValue("Mixed")
  await width.fill("4")
  await width.press("Enter")
  await page.keyboard.press("Escape")
  await expect(widthField(page)).toHaveText(/4 px$/)
  await page.mouse.click(800, 560)
  await expect(widthField(page)).toHaveText(/4 px$/)
  await expect(chip(page, "Fill")).toHaveAttribute(
    "aria-label",
    "Fill: #5e6b73"
  )
})

test("an outline only some of the objects have is Mixed, and one switch gives it to all", async ({
  page,
}) => {
  // As long as the one above on CI.
  test.slow()
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  await drag(page, [400, 500], [600, 620])
  await chip(page, "Outline").click()
  const outline = panel(page).getByRole("switch", { name: "Outline" })
  await outline.click()
  await panel(page).getByLabel("Outline colour").fill("#1e1c19")
  await page.keyboard.press("Escape")
  await drag(page, [700, 500], [900, 620])
  await tool(page, "Object selection").click()
  await drag(page, [350, 480], [950, 680])
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: mixed"
  )
  await expect(widthField(page)).toBeEnabled()
  await chip(page, "Outline").click()
  await expect(outline).not.toBeChecked()
  await expect(outline).toHaveAccessibleDescription("Mixed")
  // A colour is for them all too, and so gives one to those without.
  await panel(page).getByLabel("Outline colour").fill("#c02000")
  await expect(outline).toBeChecked()
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #c02000"
  )
  await outline.click()
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: off"
  )
  await outline.click()
  await page.keyboard.press("Escape")
  await page.mouse.click(500, 560)
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #c02000"
  )
})

test("fill, outline and width set in the bar are the next shape's, and are kept while off", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  await chip(page, "Fill").click()
  await expectPanelInPlace(page)
  // Nothing is selected, so there is nothing to act on.
  await expect(
    panel(page).getByRole("group", { name: "Object actions" })
  ).toHaveCount(0)
  await panel(page).getByLabel("Fill colour").fill("#9aa38e")
  await expect(chip(page, "Fill")).toHaveAttribute(
    "aria-label",
    "Fill: #9aa38e"
  )

  // The outline starts off, and with it what is about its line.
  const outline = panel(page).getByRole("switch", { name: "Outline" })
  await expect(outline).not.toBeChecked()
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: off"
  )
  await expect(widthField(page)).toBeDisabled()
  for (const name of ["Line ends", "Corners"])
    await expect(
      panel(page)
        .getByRole("group", { name })
        .or(panel(page).getByRole("radiogroup", { name }))
        .getByRole("radio")
        .first()
    ).toBeDisabled()
  await outline.click()
  await panel(page).getByLabel("Outline colour").fill("#c02000")
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #c02000"
  )
  await expect(widthField(page)).toBeEnabled()
  await page.keyboard.press("Escape")
  await expect(chip(page, "Fill")).toBeFocused()

  // The same panel, in the same place, from the other chip.
  await chip(page, "Outline").click()
  await expectPanelInPlace(page)
  await page.keyboard.press("Escape")
  await expect(chip(page, "Outline")).toBeFocused()

  await widthField(page).click()
  const width = page
    .getByRole("dialog", { name: "Outline width" })
    .getByRole("textbox", { name: "Width" })
  await width.fill("6")
  await width.press("Enter")
  await page.keyboard.press("Escape")
  await expect(widthField(page)).toHaveText(/6 px/)

  // Drawn with all of it, and the drawn one selected shows it as its own.
  await drag(page, [500, 300], [700, 420])
  await tool(page, "Object selection").click()
  await page.mouse.click(600, 360)
  await expect(chip(page, "Fill")).toHaveAttribute(
    "aria-label",
    "Fill: #9aa38e"
  )
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #c02000"
  )
  await expect(widthField(page)).toHaveText(/6 px/)

  // Off and on again, it is the outline it was.
  await chip(page, "Outline").click()
  await expect(
    panel(page).getByRole("group", { name: "Object actions" })
  ).toBeVisible()
  await outline.click()
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: off"
  )
  await expect(panel(page).getByLabel("Outline colour")).toHaveValue("#c02000")
  await outline.click()
  await expect(chip(page, "Outline")).toHaveAttribute(
    "aria-label",
    "Outline: #c02000"
  )
  await expect(widthField(page)).toHaveText(/6 px/)
})

test("a line is always outlined", async ({ page }) => {
  await openVectorLayer(page)
  await tool(page, "Line").click()
  await expect(widthField(page)).toBeEnabled()
  await chip(page, "Outline").click()
  const outline = panel(page).getByRole("switch", { name: "Outline" })
  await expect(outline).toBeChecked()
  await expect(outline).toBeDisabled()
})

test("a corner of the selection's box scales it", async ({ page }) => {
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  await drag(page, [500, 300], [700, 400])
  await tool(page, "Object selection").click()
  await page.mouse.click(600, 350)
  const selected = page.getByTestId("vector-selection")
  await expect(selected.getByTestId(/^selection-handle-/)).toHaveCount(4)
  const corner = (await page
    .getByTestId("selection-handle-bottom-right")
    .boundingBox())!
  const at = [
    corner.x + corner.width / 2,
    corner.y + corner.height / 2,
  ] as const
  // One press takes hold of it and scales by it, 4 px out from the shape.
  expect(Math.round(at[0])).toBe(704)
  expect(Math.round(at[1])).toBe(404)
  await drag(page, at, [at[0] + 100, at[1] + 50])
  await expect(page.getByTestId("transform-handle-rotate")).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(selected).toBeVisible()
  await expect
    .poll(async () =>
      Math.round(
        (await page.getByTestId("selection-handle-bottom-right").boundingBox())!
          .x - corner.x
      )
    )
    .toBeGreaterThan(80)
})

test("the pen marks the nodes placed, reaches for the pointer, and closes on the first", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Pen").click()
  const next = page.getByTestId("pen-next")
  const current = page.getByTestId("pen-current")
  const closes = page.getByTestId("pen-closes")
  for (const spot of PATH) await page.mouse.click(...spot)
  await page.mouse.move(800, 500, { steps: 4 })
  await expect(next).toHaveAttribute("d", /\S/)
  const last = (await current.boundingBox())!
  expect(Math.round(last.x + last.width / 2)).toBe(900)
  expect(Math.round(last.y + last.height / 2)).toBe(400)
  await expect(closes).toBeHidden()
  await page.mouse.move(501, 401, { steps: 4 })
  await expect(closes).toBeVisible()
  await page.mouse.click(501, 401)
  await expect(closes).toBeHidden()
  await expect(current).not.toHaveAttribute("d", /\S/)

  // Enter ends one it does not close.
  await page.mouse.click(500, 600)
  await page.mouse.click(700, 600)
  await expect(current).toHaveAttribute("d", /\S/)
  await page.keyboard.press("Enter")
  await expect(current).not.toHaveAttribute("d", /\S/)
})

test("the node tool's bar says what type the nodes are and changes it", async ({
  page,
}) => {
  await openVectorLayer(page)
  await drawPath(page, PATH)
  const type = typeField(page)
  const button = (name: string) =>
    bar(page).getByRole("button", { name, exact: true })
  await expect(type).toBeDisabled()
  await expect(button("Break path at nodes")).toBeDisabled()
  await expect(button("Delete nodes")).toBeDisabled()

  await page.mouse.click(...PATH[1])
  await expect(type).toHaveText("Cusp")
  await expect(button("Break path at nodes")).toBeEnabled()
  await expect(button("Join curves")).toBeDisabled()
  await type.click()
  const menu = page.getByRole("menu")
  await expect(menu.getByRole("menuitemradio")).toHaveText([
    /^Cusp⇧C$|^CuspShift\+C$/,
    /^Smooth/,
    /^Symmetric/,
    /^Auto/,
  ])
  await expect(menu.getByRole("menuitemradio", { name: /^Cusp/ })).toBeChecked()
  await menu.getByRole("menuitemradio", { name: /^Smooth/ }).click()
  await expect(type).toHaveText("Smooth")
  await expect(tip(page)).toHaveText([/Multi-select$/])

  // Two of them, of two types.
  await page.keyboard.down("Shift")
  await page.mouse.click(...PATH[0])
  await page.keyboard.up("Shift")
  await expect(type).toHaveText("Mixed")
  await expect(tip(page)).toHaveText(["2 of 3 nodes"])
  await expect(button("Join curves")).toBeDisabled()

  // The two ends are what a join is for.
  await page.mouse.click(...PATH[2])
  await page.keyboard.down("Shift")
  await page.mouse.click(...PATH[0])
  await page.keyboard.up("Shift")
  await expect(type).toHaveText("Cusp")
  await expect(button("Join curves")).toBeEnabled()

  await page.mouse.click(...PATH[1])
  await button("Delete nodes").click()
  await expect(type).toBeDisabled()
})

test("over a segment the node tool shows where a double-click adds a node", async ({
  page,
}) => {
  await openVectorLayer(page)
  await drawPath(page, PATH)
  await page.mouse.click(...PATH[1])
  const insert = page.getByTestId("node-insert")
  await expect(insert).toBeHidden()
  // Half way along the first side, and a little off it.
  await page.mouse.move(600, 353, { steps: 4 })
  await expect(insert).toBeVisible()
  const mark = (await insert.boundingBox())!
  expect(Math.abs(mark.y + mark.height / 2 - 351)).toBeLessThan(2)
  await expect(page.getByRole("img", { name: "Drawing canvas" })).toHaveCSS(
    "cursor",
    /url/
  )
  await page.mouse.dblclick(600, 350)
  await page.mouse.move(600, 600)
  await expect(insert).toBeHidden()
  await page.mouse.click(...PATH[1])
  await page.keyboard.down("Shift")
  await page.mouse.click(600, 350)
  await page.keyboard.up("Shift")
  await page.mouse.move(600, 600)
  await typeField(page).click()
  await page
    .getByRole("menu")
    .getByRole("menuitemradio", { name: /^Cusp/ })
    .click()
  await page.keyboard.press("ControlOrMeta+a")
  await expect(typeField(page)).toHaveText("Cusp")
})

const pill = (page: Page) => page.getByTestId("key-hint-pill")

test("Line ends and Corners show what each choice does over its word", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  await chip(page, "Outline").click()
  await panel(page).getByRole("switch", { name: "Outline" }).click()
  for (const [group, attribute, choices] of [
    ["Line ends", "data-ends", ["butt", "round", "square"]],
    ["Corners", "data-join", ["miter", "round", "bevel"]],
  ] as const) {
    const control = panel(page).getByRole("radiogroup", { name: group })
    const pictures = control.locator(`svg[${attribute}]`)
    await expect(pictures).toHaveCount(3)
    expect(
      await pictures.evaluateAll(
        (all, name) => all.map((one) => one.getAttribute(name)),
        attribute
      )
    ).toEqual(choices)
    expect((await control.boundingBox())!.height).toBe(58)
  }
})

test("Align to canvas moves the selected shapes to an edge, one step each", async ({
  page,
}) => {
  await openVectorLayer(page)
  await tool(page, "Rectangle").click()
  // With nothing selected there is nothing to align.
  await chip(page, "Fill").click()
  await expect(panel(page).getByRole("group")).toHaveCount(0)
  await page.keyboard.press("Escape")
  await drag(page, [500, 300], [700, 420])
  await tool(page, "Object selection").click()
  await page.mouse.click(600, 360)
  await chip(page, "Fill").click()
  const align = panel(page).getByRole("group", { name: "Align to canvas" })
  const names = [
    "Align left",
    "Align centre",
    "Align right",
    "Align top",
    "Align middle",
    "Align bottom",
  ]
  await expect(align.getByRole("button")).toHaveCount(names.length)
  for (const name of names) {
    // Away first: straight across, the last one's tooltip is still on offer.
    await page.mouse.move(100, 800, { steps: 5 })
    await expect(page.getByRole("tooltip")).toHaveCount(0)
    await align.getByRole("button", { name, exact: true }).hover()
    await expect(page.getByRole("tooltip")).toHaveText(name)
  }
  const selection = page.getByTestId("vector-selection").locator("polygon")
  const corner = async () => {
    const box = (await selection.first().boundingBox())!
    return [Math.round(box.x), Math.round(box.y)]
  }
  const drawn = await corner()
  await align.getByRole("button", { name: "Align left" }).click()
  await expect.poll(async () => (await corner())[0]).toBeLessThan(drawn[0])
  const left = await corner()
  expect(left[1]).toBe(drawn[1])
  // There already, so this is no step of its own: one undo puts it back.
  await align.getByRole("button", { name: "Align left" }).click()
  await align.getByRole("button", { name: "Align top" }).click()
  await expect.poll(async () => (await corner())[1]).toBeLessThan(drawn[1])
  // The panel stays up, for the next one.
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(corner).toEqual(left)
  await page.keyboard.press("ControlOrMeta+z")
  await expect.poll(corner).toEqual(drawn)
})

test("the pill says what the node tool can do with what the pointer is on", async ({
  page,
}) => {
  await openVectorLayer(page)
  await drawPath(page, PATH)
  await page.mouse.click(...PATH[1])
  await page.mouse.move(600, 600)
  await expect(pill(page)).toHaveCount(0)

  // A segment.
  await page.mouse.move(600, 353, { steps: 4 })
  await expect(pill(page)).toHaveText("Double-click to add a node")
  await expect(pill(page)).toHaveCSS("pointer-events", "none")
  const under = (await bar(page).boundingBox())!
  const named = (await pill(page).boundingBox())!
  expect(named.y).toBe(under.y + under.height + 8)
  expect(named.height).toBe(27)

  // An anchor with no handle, lined in vermilion.
  const bare = page.getByTestId("node-bare")
  await expect(bare).toHaveAttribute("d", "")
  await page.mouse.move(...PATH[0])
  await expect(pill(page)).toHaveText(/^(⇧|Shift)Drag out a handle$/)
  await expect(bare).not.toHaveAttribute("d", "")

  // Pulled out of it: it had no length to keep, and there is no other handle
  // to mirror.
  await page.keyboard.down("Shift")
  await drag(page, PATH[0], [520, 470], false)
  await expect(pill(page)).toHaveText("CtrlStep by 15°")
  await page.mouse.up()
  await page.keyboard.up("Shift")

  // Over the handle just pulled.
  await expect(pill(page)).toHaveText("CtrlClick to take it back")
  await expect(bare).toHaveAttribute("d", "")

  // Pulled again, it has a length.
  await drag(page, [520, 470], [540, 480], false)
  await expect(pill(page)).toHaveText(/^CtrlStep by 15°(⌥|Alt)Keep length$/)
  await page.mouse.up()
  await page.mouse.move(600, 600)
  await expect(pill(page)).toHaveCount(0)

  // The pill is the node tool's, and goes with it.
  await page.mouse.move(...PATH[2])
  await expect(pill(page)).toBeVisible()
  await page.keyboard.press("p")
  await expect(pill(page)).toHaveCount(0)
})

test("a cusp's handle being pulled can be mirrored too", async ({ page }) => {
  await openVectorLayer(page)
  await tool(page, "Pen").click()
  await page.mouse.click(...PATH[0])
  await drag(page, PATH[1], [780, 300])
  await page.mouse.click(...PATH[2])
  await page.keyboard.press("Enter")
  await tool(page, "Node").click()
  await page.mouse.click(...PATH[1])
  // Smooth, as the pen made it: Shift has nothing to mirror.
  await drag(page, [780, 300], [790, 310], false)
  await expect(pill(page)).toHaveText(/^CtrlStep by 15°(⌥|Alt)Keep length$/)
  await page.mouse.up()
  await typeField(page).click()
  await page
    .getByRole("menu")
    .getByRole("menuitemradio", { name: /^Cusp/ })
    .click()
  await drag(page, [790, 310], [780, 300], false)
  await expect(pill(page)).toHaveText(
    /^CtrlStep by 15°(⌥|Alt)Keep length(⇧|Shift)Mirror$/
  )
  await page.mouse.up()
})

test("the node tool's tip counts several nodes of one type too", async ({
  page,
}) => {
  await openVectorLayer(page)
  await drawPath(page, PATH)
  await page.mouse.click(...PATH[0])
  await page.keyboard.down("Shift")
  await page.mouse.click(...PATH[2])
  await page.keyboard.up("Shift")
  await expect(typeField(page)).toHaveText("Cusp")
  await expect(tip(page)).toHaveText(["2 of 3 nodes"])
  // The longest name leaves room for the count, if not for the key.
  await page.keyboard.press("Shift+Y")
  await expect(typeField(page)).toHaveText("Symmetric")
  await expect(tip(page)).toHaveText(["2 of 3 nodes"])
  expect(
    await bar(page).evaluate((el) => el.scrollWidth - el.clientWidth)
  ).toBeLessThanOrEqual(0)
  await page.mouse.click(...PATH[1])
  await expect(tip(page)).toHaveText([/Multi-select$/])
})

test("off a vector layer a vector tool keeps its bar, dimmed, and offers a layer", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await expect(bar(page)).toHaveCount(0)
  await page.keyboard.press("u")
  await expect(tool(page, "Rectangle")).toBeChecked()
  await expect(
    bar(page).getByRole("group", { name: "Vector tools" })
  ).toHaveCSS("opacity", "0.55")
  await page.mouse.click(720, 450)
  await expect(
    page.getByText("Shapes are drawn on a vector layer.")
  ).toBeVisible()
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await expect(
    bar(page).getByRole("group", { name: "Vector tools" })
  ).toHaveCSS("opacity", "1")
})
