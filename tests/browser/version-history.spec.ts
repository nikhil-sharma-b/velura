import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"
import { PNG } from "pngjs"

/**
 * Version history in the studio (app redesign code 40): the panel and the
 * canvas host around it, on the studio harness and its fake cloud. What the
 * engine does with restore points is version-restore-points.spec.ts's.
 *
 * Controls are found by role and name, here at the top, and the canvas is
 * judged by its pixels, so the redesign can move and reword the way in
 * without changing what is checked.
 */

const CANVAS = "Drawing canvas"
const canvas = (page: Page) => page.getByRole("img", { name: CANVAS })
const undoButton = (page: Page) => page.getByRole("button", { name: "Undo" })
const historyButton = (page: Page) =>
  page.getByRole("button", { name: "Version history", exact: true })
const historyPanel = (page: Page) =>
  page.getByRole("complementary", { name: "Version history" })
const closeButton = (page: Page) =>
  historyPanel(page).getByRole("button", { name: "Close version history" })
const now = (page: Page) =>
  historyPanel(page).getByRole("button", { name: /^Now/ })
const versions = (page: Page) =>
  historyPanel(page).getByRole("button", { name: /^Preview / })
/** The version from before the later stroke: the list runs newest first. */
const earlierVersion = (page: Page) => versions(page).last()
/** Over the painting while an earlier version is on it. */
const previewBar = (page: Page) =>
  page.getByRole("toolbar", { name: "Version preview" })
const backToNow = (page: Page) =>
  previewBar(page).getByRole("button", { name: "Back to now" })
const restore = (page: Page) =>
  previewBar(page).getByRole("button", { name: "Restore this version" })
const question = (page: Page) =>
  page.getByRole("alertdialog", { name: /^Restore Today / })
const confirmRestore = (page: Page) =>
  question(page).getByRole("button", { name: "Restore", exact: true })
const colourButton = (page: Page) =>
  page.getByRole("button", { name: "Colour", exact: true })
const COLOUR_FIELD = "Hex colour"
const colourPanel = (page: Page) =>
  page.getByRole("textbox", { name: COLOUR_FIELD })

/** The strokes the tests paint, by how far down the canvas each one runs. */
const STROKES = { earlier: 0.45, later: 0.6 }
type Stroke = keyof typeof STROKES
const STROKE_LENGTH = 120

/** Where a stroke starts, in canvas pixels: the middle, clear of the controls. */
async function startOf(page: Page, stroke: Stroke) {
  const { width, height } = (await canvas(page).boundingBox())!
  return {
    x: Math.round(width / 2),
    y: Math.round(height * STROKES[stroke]),
  }
}

/** The strokes on the canvas now, with every control over it left out. */
async function strokesOn(page: Page): Promise<Stroke[]> {
  const drawing = `canvas[aria-label="${CANVAS}"]`
  const image = PNG.sync.read(
    await canvas(page).screenshot({
      style: `:not(${drawing}, :has(${drawing})) {
        opacity: 0 !important;
        transition: none !important;
      }`,
    })
  )
  const found: Stroke[] = []
  for (const stroke of Object.keys(STROKES) as Stroke[]) {
    const { x, y } = await startOf(page, stroke)
    // Averaged along its length: the brush is a pencil, and its grain leaves
    // paper showing at any one pixel. Bare paper is 255 all the way.
    let sum = 0
    for (let along = 0; along < STROKE_LENGTH; along++)
      sum += image.data[(y * image.width + x + along) * 4]!
    const mean = sum / STROKE_LENGTH
    if (mean < 230) found.push(stroke)
  }
  return found
}

const expectStrokes = (page: Page, strokes: Stroke[]) =>
  expect.poll(() => strokesOn(page)).toEqual(strokes)

async function paint(page: Page, stroke: Stroke) {
  const { x, y } = await startOf(page, stroke)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + STROKE_LENGTH, y, { steps: 12 })
  await page.mouse.up()
  await expect.poll(() => strokesOn(page)).toContain(stroke)
}

/** Syncs as switching away from the tab does, which leaves a version behind. */
async function sync(page: Page) {
  const kept = () =>
    page.evaluate(
      async () => (await window.fakeCloud.remote.listVersions()).length
    )
  const before = await kept()
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange"))
  )
  await expect.poll(kept).toBeGreaterThan(before)
}

const expectReady = (page: Page) =>
  expect(page.getByRole("main")).toHaveAttribute("data-engine-status", "ready")

async function openStudio(page: Page) {
  await page.goto("http://127.0.0.1:3101/tests/harness/studio.html")
  await expectReady(page)
  // The panel's spinner turns until its step is done. Without a GPU every
  // turn redraws the page on the processor, which can starve the very
  // readback the step is waiting for.
  await page.addStyleTag({ content: "* { animation: none !important }" })
}

/**
 * The studio with history open on a painting that has moved on from its
 * earlier version. The later stroke is synced as well, so that restoring has
 * something to send: what the cloud already holds needs no sync.
 */
async function openHistory(page: Page) {
  await openStudio(page)
  await paint(page, "earlier")
  await sync(page)
  await paint(page, "later")
  await sync(page)
  // A version is listed before the save that made it is done, and the panel
  // reads the list again once it is: nothing is done to the list until then.
  await expect(page.getByTestId("sync-status")).toHaveAttribute(
    "data-sync-state",
    "saved"
  )
  await historyButton(page).click()
  await expect(versions(page)).toHaveCount(2)
}

async function previewEarlier(page: Page) {
  await earlierVersion(page).click()
  await expect(backToNow(page)).toBeVisible()
  await expectStrokes(page, ["earlier"])
}

test("after a sync the history lists now and the earlier version", async ({
  page,
}) => {
  await openStudio(page)
  await paint(page, "earlier")
  await sync(page)
  await expect(historyPanel(page)).toHaveCount(0)
  await historyButton(page).click()
  await expect(now(page)).toBeVisible()
  await expect(versions(page)).toHaveCount(1)
})

test("a previewed version is on the canvas until Back to now", async ({
  page,
}) => {
  await openHistory(page)
  await expectStrokes(page, ["earlier", "later"])
  await previewEarlier(page)
  await backToNow(page).click()
  await expectStrokes(page, ["earlier", "later"])
  await expect(historyPanel(page)).toBeVisible()
})

test("with drying paused, the pill is held back while a version is on the canvas", async ({
  page,
}) => {
  await openStudio(page)
  await page.keyboard.press("ControlOrMeta+k")
  await page
    .getByRole("combobox", { name: "Search commands" })
    .fill("Pause or resume drying")
  await page.getByRole("option", { name: "Pause or resume drying" }).click()
  await paint(page, "earlier")
  await sync(page)
  await paint(page, "later")
  await sync(page)
  await historyButton(page).click()
  const pill = page.getByRole("button", { name: "Drying paused" })
  await expect(pill).toBeEnabled()

  await previewEarlier(page)
  await expect(pill).toHaveAttribute("aria-disabled", "true")
  await backToNow(page).click()
  await expect(pill).toBeEnabled()
})

test("what was undone before a preview can still be redone after it", async ({
  page,
}) => {
  await openHistory(page)
  await undoButton(page).click()
  await expectStrokes(page, ["earlier"])
  await undoButton(page).click()
  await expectStrokes(page, [])
  const redo = page.getByRole("button", { name: "Redo" })
  await expect(redo).not.toHaveAttribute("aria-disabled", "true")

  await previewEarlier(page)
  await expect(redo).toHaveAttribute("aria-disabled", "true")
  await backToNow(page).click()
  await expectStrokes(page, [])

  await redo.click()
  await expectStrokes(page, ["earlier"])
  await redo.click()
  await expectStrokes(page, ["earlier", "later"])
  // Only the steps there were: the version is not there to be redone.
  await expect(redo).toHaveAttribute("aria-disabled", "true")
})

test("closing the history during a preview brings the painting back", async ({
  page,
}) => {
  await openHistory(page)
  await previewEarlier(page)
  await closeButton(page).click()
  await expect(historyPanel(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier", "later"])

  await historyButton(page).click()
  await previewEarlier(page)
  await historyButton(page).click()
  await expect(historyPanel(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier", "later"])
})

test("Escape goes back to now, and then closes the history", async ({
  page,
}) => {
  await openHistory(page)
  await earlierVersion(page).press("Enter")
  await expect(backToNow(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(previewBar(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier", "later"])
  await expect(historyPanel(page)).toBeVisible()

  await now(page).focus()
  await page.keyboard.press("Escape")
  await expect(historyPanel(page)).toHaveCount(0)
  // What opened it has the keyboard's place back.
  await expect(historyButton(page)).toBeFocused()
})

test("restoring asks first, and keeps the painting as it was as a version", async ({
  page,
}) => {
  await openHistory(page)
  await previewEarlier(page)
  await restore(page).click()
  await expect(question(page)).toContainText("saved as a version first")
  await expect(confirmRestore(page)).toBeFocused()
  await question(page).getByRole("button", { name: "Cancel" }).click()
  await expect(question(page)).toHaveCount(0)
  await expect(previewBar(page)).toBeVisible()

  await restore(page).click()
  await confirmRestore(page).click()
  await expect(historyPanel(page)).toHaveCount(0)
  await expect(previewBar(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier"])

  await historyButton(page).click()
  const saved = versions(page).filter({ hasText: "Saved before a restore" })
  await expect(saved).toHaveCount(1)
  await saved.click()
  await expect(backToNow(page)).toBeVisible()
  await expectStrokes(page, ["earlier", "later"])
})

test("with the cloud failing nothing is restored, and it can be tried again", async ({
  page,
}) => {
  await openHistory(page)
  await previewEarlier(page)
  await page.evaluate(() => window.fakeCloud.setFailing(true))
  await restore(page).click()
  await confirmRestore(page).click()
  await expect(question(page).getByRole("alert")).toHaveText(
    "That version could not be saved. Try restoring it again."
  )
  await expect(confirmRestore(page)).toBeFocused()
  await expect(page.getByText(/^Previewing Today /)).toBeVisible()

  await page.evaluate(() => window.fakeCloud.setFailing(false))
  await confirmRestore(page).click()
  await expect(historyPanel(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier"])
})

test("a restored version that did not sync says it is on this device", async ({
  page,
}) => {
  await openHistory(page)
  await previewEarlier(page)
  // The painting as it was gets through, and the version does not.
  await page.evaluate(() => window.fakeCloud.setFailing(true, 1))
  await restore(page).click()
  await confirmRestore(page).click()
  await expect(page.getByText(/^Restored on this device/)).toBeVisible()
  await expect(historyPanel(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier"])
})

test("a version that cannot be opened says so on its row and leaves the canvas alone", async ({
  page,
}) => {
  await openHistory(page)
  await page.evaluate(() => window.fakeCloud.dropVersions())
  await earlierVersion(page).click()
  await expect(earlierVersion(page)).toContainText(
    "Couldn’t open. Try another one."
  )
  await expect(historyPanel(page).getByRole("alert")).toContainText(
    "couldn’t be opened"
  )
  await expect(previewBar(page)).toHaveCount(0)
  await expectStrokes(page, ["earlier", "later"])
})

test("during a preview painting is off, and the view is not", async ({
  page,
}) => {
  await openHistory(page)
  await colourButton(page).click()
  await expect(colourPanel(page)).toBeVisible()
  await previewEarlier(page)
  await expect(colourPanel(page)).toHaveCount(0)

  const off = page.locator("[inert]")
  for (const name of ["Colour", "Brush tool", "Show layers"])
    await expect(off.getByRole("button", { name, exact: true })).toHaveCount(1)
  for (const name of ["Undo", "Redo", "Share & export"])
    await expect(page.getByRole("button", { name })).toHaveAttribute(
      "aria-disabled",
      "true"
    )
  await expect(off.getByRole("button", { name: /^Fit / })).toHaveCount(0)

  const { x, y } = await startOf(page, "later")
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + STROKE_LENGTH, y, { steps: 12 })
  await page.mouse.up()
  await expectStrokes(page, ["earlier"])

  await backToNow(page).click()
  await expectStrokes(page, ["earlier", "later"])
  await expect(off).toHaveCount(0)
})

test("an image pasted during a preview is not placed, and says why", async ({
  page,
}) => {
  await openHistory(page)
  await previewEarlier(page)
  await page.evaluate(() => {
    const data = new DataTransfer()
    data.items.add(new File(["x"], "photo.png", { type: "image/png" }))
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }))
  })
  await expect(
    page.getByText("Go back to now to place an image.")
  ).toBeVisible()
})

test("the palette opens the history, in the place of the document's card", async ({
  page,
}) => {
  await openStudio(page)
  await page.getByRole("button", { name: "Harness" }).click()
  await expect(page.getByRole("dialog", { name: "Document" })).toBeVisible()
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByRole("combobox").fill("version history")
  await page.keyboard.press("Enter")
  await expect(historyPanel(page)).toBeVisible()
  await expect(page.getByRole("dialog", { name: "Document" })).toHaveCount(0)
  await expect(historyPanel(page)).toContainText("No earlier versions yet")
})

test("until the versions have come, the painting as it is stands over empty rows", async ({
  page,
}) => {
  await openStudio(page)
  await page.evaluate(() => {
    const { remote } = window.fakeCloud
    const listVersions = remote.listVersions
    remote.listVersions = () =>
      new Promise((resolve) =>
        window.addEventListener("focusin", () => resolve(listVersions()), {
          once: true,
        })
      )
  })
  await historyButton(page).dispatchEvent("click")
  await expect(now(page)).toBeVisible()
  await expect(historyPanel(page).getByRole("status")).toHaveText(
    "Looking for earlier versions"
  )
  const loading = await historyPanel(page).boundingBox()
  expect(loading).toMatchObject({ width: 300, height: 520 })

  await now(page).focus()
  await expect(historyPanel(page).getByRole("status")).toHaveCount(0)
  await expect(historyPanel(page)).toContainText("No earlier versions yet")
})

test("the history stays while a version is still opening", async ({ page }) => {
  await openHistory(page)
  await page.evaluate(() => window.fakeCloud.setHoldingVersions(true))
  await earlierVersion(page).click()
  // Forced, as the button may be disabled for as long as this lasts.
  await historyButton(page).click({ force: true })
  await expect(backToNow(page)).toHaveCount(0)

  // Had that closed it, the version would land with no way back from it.
  await page.evaluate(() => window.fakeCloud.setHoldingVersions(false))
  await expect(backToNow(page)).toBeVisible()
  await expectStrokes(page, ["earlier"])
})

test("signed out, the studio has no history", async ({ page }) => {
  await page.goto("/")
  await expectReady(page)
  await expect(undoButton(page)).toBeVisible()
  await expect(historyButton(page)).toHaveCount(0)
})
