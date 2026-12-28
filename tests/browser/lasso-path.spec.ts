import { expect, test, type Page } from "@playwright/test"

/** The lassos while they are drawn (23c, 23d). */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

const INK = "#1e1c19"
const PAPER = "#fbf9f4"
const VERMILION = "rgb(217, 84, 43)"

type Spot = readonly [x: number, y: number]
/** 23d's points. */
const CORNERS: readonly Spot[] = [
  [790, 150],
  [1100, 110],
  [1175, 300],
  [1010, 430],
  [790, 380],
]

const feather = (page: Page) =>
  page
    .getByRole("toolbar", { name: "Selection" })
    .getByRole("button", { name: /^Feather/ })
const tip = (page: Page) => page.getByTestId("bar-tip")

async function openStudio(page: Page, tool: string) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.mouse.move(720, 450)
  await page.keyboard.press(tool)
}

const numbers = (d: string | null) => (d?.match(/-?[\d.]+/g) ?? []).map(Number)

/** The marks as drawn: each line's points, the squares' middles, the circle. */
async function marks(page: Page) {
  const svg = page.getByTestId("lasso-path")
  const [paper, ink, closing, squares] = await svg
    .locator("path")
    .evaluateAll((paths) => paths.map((path) => path.getAttribute("d")))
  const pairs = (d: string | null) => {
    const at = numbers(d)
    return at.flatMap((x, i) =>
      i % 2 ? [] : [[Math.round(x), Math.round(at[i + 1])]]
    )
  }
  expect(paper).toBe(ink)
  const circle = await svg.locator("circle").evaluate((mark) => {
    const style = getComputedStyle(mark)
    return style.display === "none"
      ? null
      : {
          at: [
            Number(mark.getAttribute("cx")),
            Number(mark.getAttribute("cy")),
          ],
          // Its line is drawn half in and half out of its radius.
          size:
            2 * Number(mark.getAttribute("r")) + parseFloat(style.strokeWidth),
          line: parseFloat(style.strokeWidth),
          colour: style.stroke,
        }
  })
  return {
    path: pairs(ink),
    closing: pairs(closing),
    squares: (squares ?? "")
      .split("M")
      .slice(1)
      .map((d) => numbers(d).slice(0, 2))
      .map(([x, y]) => [x + 2.5, y + 2.5]),
    circle,
  }
}

const NONE = { path: [], closing: [], squares: [], circle: null }

test("the lasso shows its open path and what letting go will close", async ({
  page,
}) => {
  await openStudio(page, "l")
  await expect(tip(page)).toContainText("Select all")
  await page.mouse.move(489, 144)
  await page.mouse.down()
  await page.mouse.move(680, 200, { steps: 4 })
  await page.mouse.move(600, 420, { steps: 4 })
  await page.mouse.move(370, 243, { steps: 4 })
  await expect(tip(page)).toHaveText("Let go to close")

  await expect
    .poll(async () => (await marks(page)).closing)
    .toEqual([
      [489, 144],
      [370, 243],
    ])
  const drawn = await marks(page)
  expect(drawn.path.at(0)).toEqual([489, 144])
  expect(drawn.path).toContainEqual([680, 200])
  expect(drawn.path.at(-1)).toEqual([370, 243])
  expect(drawn.squares).toEqual([])
  expect(drawn.circle).toMatchObject({ at: [489, 144], size: 6, line: 1 })

  // The selection's own outline, and a finer dash for what is not drawn yet.
  const [paper, ink, closing] = await page
    .getByTestId("lasso-path")
    .locator("path")
    .all()
  await expect(paper).toHaveAttribute("stroke", PAPER)
  await expect(ink).toHaveAttribute("stroke", INK)
  await expect(ink).toHaveAttribute("stroke-dasharray", "4 4")
  await expect(closing).toHaveAttribute("stroke-dasharray", "2 4")
  await expect(closing).toHaveAttribute("stroke-opacity", "0.6")

  await page.mouse.up()
  await expect.poll(() => marks(page)).toEqual(NONE)
  await expect(feather(page)).toBeEnabled()
  await expect(tip(page)).toContainText(/Add.*Subtract/)
})

test("the polygonal lasso marks its points and rings the one that closes it", async ({
  page,
}) => {
  await openStudio(page, "Shift+L")
  for (const [x, y] of CORNERS.slice(0, 2)) await page.mouse.click(x, y)
  await expect(tip(page)).toHaveText("Double-click closes")
  // Two points hold no area, so the first does not close them.
  await page.mouse.move(790, 150)
  await expect
    .poll(async () => (await marks(page)).closing)
    .toEqual([CORNERS[1], CORNERS[0]])
  expect((await marks(page)).circle).toBeNull()

  for (const [x, y] of CORNERS.slice(2)) await page.mouse.click(x, y)
  await page.mouse.move(700, 300)
  await expect
    .poll(() => marks(page))
    .toEqual({
      path: CORNERS,
      closing: [CORNERS[4], [700, 300]],
      squares: CORNERS,
      circle: null,
    })

  // Near the first point is on it: the dash goes where the click would.
  await page.mouse.move(795, 155)
  await expect
    .poll(() => marks(page))
    .toEqual({
      path: CORNERS,
      closing: [CORNERS[4], CORNERS[0]],
      squares: CORNERS.slice(1),
      circle: { at: CORNERS[0], size: 12, line: 2, colour: VERMILION },
    })
  await page.mouse.move(799, 150)
  await expect.poll(async () => (await marks(page)).circle).toBeNull()

  // Off the canvas there is no next side to show.
  await feather(page).hover({ force: true })
  await expect.poll(async () => (await marks(page)).closing).toEqual([])

  await page.mouse.click(795, 155)
  await expect.poll(() => marks(page)).toEqual(NONE)
  await expect(feather(page)).toBeEnabled()
})

test("a polygon's marks stay on the painting as the view moves, and Escape clears them", async ({
  page,
}) => {
  await openStudio(page, "Shift+L")
  for (const [x, y] of CORNERS) await page.mouse.click(x, y)
  await expect.poll(async () => (await marks(page)).path).toEqual(CORNERS)
  await page.mouse.wheel(0, 60)
  await expect
    .poll(async () => {
      const { path } = await marks(page)
      return path.map(([x, y], i) => [x - CORNERS[i][0], y - CORNERS[i][1]])
    })
    .toEqual(CORNERS.map(() => [0, -60]))

  await page.keyboard.press("Escape")
  await expect.poll(() => marks(page)).toEqual(NONE)
  await expect(feather(page)).toBeDisabled()
  await expect(tip(page)).toContainText("Select all")
})

test.describe("on a display of twice the density", () => {
  test.use({ deviceScaleFactor: 2 })

  test("the ring closes the outline from anywhere on it", async ({ page }) => {
    await openStudio(page, "Shift+L")
    for (const [x, y] of CORNERS) await page.mouse.click(x, y)
    await page.mouse.move(784, 150)
    await expect
      .poll(async () => (await marks(page)).circle)
      .toMatchObject({ size: 12 })
    await page.mouse.click(784, 150)
    await expect.poll(() => marks(page)).toEqual(NONE)
    await expect(feather(page)).toBeEnabled()
  })
})

test("the selection it adds to stays outlined, and one it replaces goes", async ({
  page,
}) => {
  await openStudio(page, "m")
  await page.mouse.move(300, 200)
  await page.mouse.down()
  await page.mouse.move(600, 500, { steps: 4 })
  await page.mouse.up()
  await expect(feather(page)).toBeEnabled()

  // Across the outline's left edge, where there is nothing else to see.
  const edge = { x: 296, y: 300, width: 10, height: 60 }
  const outlined = async () => {
    const { PNG } = await import("pngjs")
    const { data } = PNG.sync.read(await page.screenshot({ clip: edge }))
    return data.some((value, i) => i % 4 === 0 && value < 100)
  }
  await expect.poll(outlined).toBe(true)
  await page.keyboard.press("l")
  const draw = async () => {
    await page.mouse.move(700, 300)
    await page.mouse.down()
    await page.mouse.move(900, 320, { steps: 4 })
    await page.mouse.move(800, 600, { steps: 4 })
    await expect(tip(page)).toHaveText("Let go to close")
  }
  await page.keyboard.down("Shift")
  await draw()
  await expect.poll(outlined).toBe(true)
  await page.mouse.up()
  await page.keyboard.up("Shift")
  await draw()
  await expect.poll(outlined).toBe(false)
  await page.mouse.up()
})

test("with nothing selected the palette says what each command needs", async ({
  page,
}) => {
  await openStudio(page, "m")
  await page.keyboard.press("ControlOrMeta+k")
  for (const [query, name] of [
    ["deselect", "Deselect"],
    ["invert selection", "Invert selection"],
    ["copy selection", "Copy selection to new layer"],
    ["feather", "Feather selection"],
  ]) {
    await page.getByRole("combobox").fill(query)
    const row = page.getByRole("option", { name: new RegExp(`^${name}`) })
    await expect(row).toContainText("Needs a selection")
    await expect(row).toHaveAttribute("aria-disabled", "true")
    await expect(
      page.getByText("1 command · 1 needs a selection")
    ).toBeVisible()
  }
  await page.keyboard.press("Escape")

  await page.keyboard.press("ControlOrMeta+a")
  await expect(feather(page)).toBeEnabled()
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByRole("combobox").fill("deselect")
  await page.getByRole("option", { name: /^Deselect/ }).click()
  await expect(feather(page)).toBeDisabled()
})
