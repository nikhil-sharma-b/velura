import type { Locator, Page } from "@playwright/test"

import {
  brushDot,
  brushPicker,
  currentBrush,
  expect,
  openBrushLibrary,
  openBrushPicker,
  showLayers,
  test,
} from "./studio-test"

/**
 * The bottom edge's current brush and the short list it opens (app redesign
 * 03, 38k): another brush, vector brush or eraser tip is a click away, and the
 * whole library is one row further.
 */

const VIEW = { width: 1440, height: 900 }
test.use({ viewport: VIEW })

async function openStudio(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  // The brush a new painting starts with, once it is in the hand.
  await expect(currentBrush(page)).toHaveAccessibleName("Choose brush: Pencil")
}

const row = (page: Page, name: string) =>
  brushPicker(page).getByRole("button", { name, exact: true })

const undo = (page: Page) => page.getByRole("button", { name: "Undo" })

async function stroke(page: Page) {
  await page.mouse.move(500, 200)
  await page.mouse.down()
  await page.mouse.move(700, 240, { steps: 8 })
  await page.mouse.up()
}

/** Where everything on the bottom edge is. */
const edgeBoxes = (page: Page) =>
  page
    .getByTestId("edge-bottom")
    .locator("button, input")
    .evaluateAll((controls) =>
      controls.map((control) => {
        const { x, y, width, height } = control.getBoundingClientRect()
        return { x, y, width, height }
      })
    )

/** Where the picker ends up, once it has risen into place. */
async function pickerBox(page: Page) {
  await brushPicker(page).evaluate((element) =>
    Promise.all(element.getAnimations().map((each) => each.finished))
  )
  return (await brushPicker(page).boundingBox())!
}

/** Whether a preview has a stroke in it, rather than an empty box. */
const isDrawn = (canvas: HTMLCanvasElement) =>
  canvas
    .getContext("2d")!
    .getImageData(0, 0, canvas.width, canvas.height)
    .data.some((value, i) => i % 4 === 3 && value > 60)

/** A row draws its stroke once it is in sight. */
async function expectDrawn(row: Locator) {
  await row.scrollIntoViewIfNeeded()
  await expect.poll(() => row.locator("canvas").evaluate(isDrawn)).toBe(true)
}

test("the current brush opens the picker above it, and nothing on the edge moves", async ({
  page,
}) => {
  await openStudio(page)
  const before = await edgeBoxes(page)
  await openBrushPicker(page)
  const picker = await pickerBox(page)
  const pill = (await currentBrush(page).boundingBox())!
  expect(pill).toMatchObject({ width: 64, height: 28 })
  expect(picker.width).toBe(288)
  expect(picker.x + picker.width / 2).toBeCloseTo(pill.x + pill.width / 2, 0)
  expect(pill.y - (picker.y + picker.height)).toBeCloseTo(12, 0)
  expect(await edgeBoxes(page)).toEqual(before)

  // Another set is as tall, so what is under the hand stays there.
  await brushPicker(page).getByRole("button", { name: "Built-in" }).click()
  await page.getByRole("menuitemradio", { name: "Wet" }).click()
  await expect(row(page, "Oil flat")).toBeVisible()
  expect(await pickerBox(page)).toEqual(picker)
})

test("each row has the brush's name and stroke, and the current one is marked", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  for (const name of ["Pencil", "Charcoal", "Inking pen", "Marker"]) {
    await expect(row(page, name)).toHaveText(name)
    await expectDrawn(row(page, name))
  }
  await expect(row(page, "Pencil")).toHaveAttribute("aria-pressed", "true")
  await expect(row(page, "Pencil")).toHaveCSS(
    "background-color",
    "rgb(232, 228, 219)"
  )
  await expect(row(page, "Marker")).toHaveAttribute("aria-pressed", "false")
  await row(page, "Marker").hover()
  await expect(row(page, "Marker")).toHaveCSS(
    "background-color",
    "rgb(239, 235, 227)"
  )
})

/**
 * What is behind the current brush, against ink at each share it can have. The
 * colours are worked out beside the button, where the same ink is in force.
 */
const behind = (page: Page) =>
  currentBrush(page).evaluate((button) => {
    const probe = button.parentElement!.appendChild(document.createElement("i"))
    const share = [0, 6, 8, 10].find((percent) => {
      probe.style.backgroundColor = percent
        ? `color-mix(in oklab, var(--ink) ${percent}%, transparent)`
        : "transparent"
      return (
        getComputedStyle(probe).backgroundColor ===
        getComputedStyle(button).backgroundColor
      )
    })
    probe.remove()
    return share
  })

for (const colorScheme of ["light", "dark"] as const)
  test(`the current brush has a pill only while its picker is open (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await openStudio(page)
    await expect.poll(() => behind(page)).toBe(0)
    const box = (await currentBrush(page).boundingBox())!
    expect([box.width, box.height]).toEqual([64, 28])

    await currentBrush(page).hover()
    await expect.poll(() => behind(page)).toBe(6)
    await page.mouse.down()
    await expect.poll(() => behind(page)).toBe(10)
    await page.mouse.up()

    // The pointer is still on it: the pill is the one drawn, not the hover's.
    await expect(brushPicker(page)).toBeVisible()
    await expect.poll(() => behind(page)).toBe(8)
    await page.mouse.move(100, 100)
    await expect.poll(() => behind(page)).toBe(8)

    await currentBrush(page).hover()
    await page.mouse.down()
    await expect.poll(() => behind(page)).toBe(10)
    await page.mouse.up()
    await expect(brushPicker(page)).toHaveCount(0)
    await page.mouse.move(100, 100)
    await expect.poll(() => behind(page)).toBe(0)
  })

test("the current brush and its picker sit where the frames draw them", async ({
  page,
}) => {
  await openStudio(page)
  expect((await currentBrush(page).boundingBox())!.x).toBe(594)
  await openBrushPicker(page)
  await expect.poll(async () => (await pickerBox(page)).x).toBe(482)
})

test("picking a brush puts it in the hand and closes the picker", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  await row(page, "Charcoal").click()
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose brush: Charcoal"
  )
  // Its own size came with it.
  await expect(brushDot(page)).toHaveAccessibleName(/size 18 px/)
  await openBrushPicker(page)
  await expect(row(page, "Charcoal")).toHaveAttribute("aria-pressed", "true")
})

test("a brush picked with another tool in hand is the one that paints next", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("s")
  const smudge = page.getByRole("button", { name: "Smudge tool" })
  await expect(smudge).toHaveAttribute("aria-pressed", "true")
  await openBrushPicker(page)
  await row(page, "Marker").click()
  await expect(smudge).toHaveAttribute("aria-pressed", "false")
  await expect(
    page.getByRole("button", { name: "Brush tool", exact: true })
  ).toHaveAttribute("aria-pressed", "true")
})

test("Escape closes the picker, and so does a stroke, which lands", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  await page.keyboard.press("Escape")
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toBeFocused()

  await openBrushPicker(page)
  await expect(undo(page)).toBeDisabled()
  await stroke(page)
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(undo(page)).toBeEnabled()
})

test("search looks in every set, and Escape ends it before the picker", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  const box = await pickerBox(page)
  await brushPicker(page)
    .getByRole("button", { name: "Search brushes" })
    .click()
  const field = brushPicker(page).getByRole("searchbox", {
    name: "Search brushes",
  })
  await expect(field).toBeFocused()
  await field.fill("oil")
  await expect(row(page, "Oil flat")).toBeVisible()
  await expect(row(page, "Pencil")).toHaveCount(0)
  await field.fill("zxq")
  await expect(brushPicker(page)).toContainText("No brushes match “zxq”")
  expect(await pickerBox(page)).toEqual(box)

  await page.keyboard.press("Escape")
  await expect(field).toHaveCount(0)
  await expect(row(page, "Pencil")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toBeFocused()
})

test("another tool taken up during a search ends it", async ({ page }) => {
  await openStudio(page)
  await openBrushPicker(page)
  await brushPicker(page)
    .getByRole("button", { name: "Search brushes" })
    .click()
  await page.keyboard.type("oil")
  await row(page, "Oil flat").focus()
  await page.keyboard.press("e")
  await expect(row(page, "Solid eraser")).toBeVisible()
  // One Escape, as there is no search left to end.
  await page.keyboard.press("Escape")
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toBeFocused()
})

test("the picker opens on the set the current brush is in", async ({
  page,
}) => {
  await openStudio(page)
  await openBrushPicker(page)
  await brushPicker(page).getByRole("button", { name: "Built-in" }).click()
  await page.getByRole("menuitemradio", { name: "Fluid" }).click()
  await row(page, "Ink wash").click()
  await openBrushPicker(page)
  await expect(
    brushPicker(page).getByRole("button", { name: "Fluid" })
  ).toBeVisible()
  await expect(row(page, "Ink wash")).toHaveAttribute("aria-pressed", "true")
})

test("All brushes… opens the full library, and a brush picked there closes it", async ({
  page,
}) => {
  await openStudio(page)
  const library = await openBrushLibrary(page)
  await expect(brushPicker(page)).toHaveCount(0)
  await library
    .getByRole("button", { name: "Paint with Airbrush", exact: true })
    .click()
  await expect(library).toHaveCount(0)
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose brush: Airbrush"
  )

  // By the keyboard, the way back is to where it was opened from.
  await openBrushLibrary(page)
  await page.keyboard.press("Escape")
  await expect(library).toHaveCount(0)
  await expect(currentBrush(page)).toBeFocused()
})

test("the full library keeps what is in it as it fades", async ({ page }) => {
  await openStudio(page)
  await page.addStyleTag({
    content:
      "[data-slot=dialog-content][data-state=closed] { animation-duration: 3s !important }",
  })
  await openBrushLibrary(page)
  await page.keyboard.press("Escape")
  const leaving = page.locator("[data-slot=dialog-content][data-state=closed]")
  await expect(leaving).toContainText("Airbrush")
})

test("on a vector layer the picker lists vector brushes, and takes up the tool that draws with them", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose vector brush: Pressure"
  )
  await openBrushPicker(page)
  await expect(row(page, "Pressure")).toHaveAttribute("aria-pressed", "true")
  await expect(row(page, "Charcoal")).toHaveCount(0)
  for (const name of ["Dip pen", "Marker", "Wiggly"])
    await expectDrawn(row(page, name))
  await row(page, "Dip pen").click()
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose vector brush: Dip pen"
  )
  await expect(
    page.getByRole("radio", { name: "Vector brush", exact: true })
  ).toBeChecked()

  // What is on the layer it is over is what counts, not the last one.
  await page.getByRole("button", { name: "Add layer", exact: true }).click()
  await page.keyboard.press("b")
  await expect(currentBrush(page)).toHaveAccessibleName("Choose brush: Pencil")
})

test("a vector brush picked with a shape selected leaves it selected, to be applied from the library", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.getByRole("radio", { name: "Vector brush", exact: true }).click()
  await stroke(page)
  await page
    .getByRole("radio", { name: "Object selection", exact: true })
    .click()
  await page.mouse.click(600, 220)
  await openBrushPicker(page)
  await row(page, "Marker").click()
  await openBrushPicker(page)
  await row(page, "All brushes…").click()
  await expect(
    page
      .getByRole("dialog", { name: "Brushes", exact: true })
      .getByRole("button", { name: "Apply brush" })
  ).toBeEnabled()
})

test("a vector brush picked with the pen's new path selected leaves it selected", async ({
  page,
}) => {
  await openStudio(page)
  await showLayers(page)
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await page.getByRole("radio", { name: "Pen", exact: true }).click()
  await page.mouse.click(500, 220)
  await page.mouse.click(700, 260)
  // Enter leaves the path open.
  await page.keyboard.press("Enter")
  await openBrushPicker(page)
  await row(page, "Marker").click()
  const library = await openBrushLibrary(page)
  await expect(
    library.getByRole("button", { name: "Apply brush" })
  ).toBeEnabled()
})

test("the eraser shows its tip, and offers Solid and Pressure", async ({
  page,
}) => {
  await openStudio(page)
  const before = await edgeBoxes(page)
  await page.keyboard.press("e")
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose eraser: Solid eraser"
  )
  expect(await currentBrush(page).locator("canvas").evaluate(isDrawn)).toBe(
    true
  )
  await openBrushPicker(page)
  const picker = await pickerBox(page)
  const pill = (await currentBrush(page).boundingBox())!
  expect(picker.width).toBe(320)
  expect(pill.y - (picker.y + picker.height)).toBeCloseTo(12, 0)
  await expect(brushPicker(page).getByRole("button")).toHaveText([
    "Solid eraserSame width at any pressure",
    "Pressure eraserWider as you press",
  ])
  await expect(row(page, "Solid eraser")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await row(page, "Pressure eraser").click()
  await expect(brushPicker(page)).toHaveCount(0)
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose eraser: Pressure eraser"
  )
  expect(await edgeBoxes(page)).toEqual(before)
})
