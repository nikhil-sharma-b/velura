import { readFile } from "node:fs/promises"

import type { Page } from "@playwright/test"

import { expect, openBrushLibrary, test } from "./studio-test"

/**
 * The card the document's name opens (app redesign code 39): what the painting
 * is called, what it lies on, how wet paint dries there, and the ways to
 * another piece. Signed out on the studio itself, signed in on the harness and
 * its fake document. What a paper, a board or a pause does to the paint is the
 * fluid specs'.
 */

test.use({ viewport: { width: 1440, height: 900 } })

const nameButton = (page: Page) =>
  page.getByTestId("edge-top").locator("button[aria-haspopup=dialog]").first()
const card = (page: Page) =>
  page.getByRole("dialog", { name: "Document", exact: true })
const nameField = (page: Page) =>
  card(page).getByRole("textbox", { name: "Name", exact: true })
const keys = (page: Page) => card(page).locator("[data-slot=key-hint]")
const notSaved = "Could not save this name. Try again."
const undo = (page: Page) =>
  page.getByRole("button", { name: "Undo", exact: true })

async function openStudio(page: Page, at = "/") {
  await page.goto(at)
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
}

const openSignedIn = (page: Page) =>
  openStudio(page, "http://127.0.0.1:3101/tests/harness/studio.html")

async function openCard(page: Page) {
  await nameButton(page).click()
  await expect(card(page)).toBeVisible()
  // Where it stays, once it has grown to it.
  await expect(card(page)).toHaveCSS("opacity", "1")
}

/** A stroke across the canvas, clear of the card. */
async function stroke(page: Page, y = 600) {
  await page.mouse.move(700, y)
  await page.mouse.down()
  await page.mouse.move(900, y, { steps: 8 })
  await page.mouse.up()
}

test.describe("the card", () => {
  test("opens under the name, which says what is in it", async ({ page }) => {
    await openStudio(page)
    await expect(nameButton(page)).toHaveText("Untitled")
    await nameButton(page).hover()
    await expect(page.getByRole("tooltip")).toHaveText(
      "Name, paper, board and drying"
    )

    await openCard(page)
    await expect(page.getByRole("tooltip")).toHaveCount(0)
    const name = (await nameButton(page).boundingBox())!
    await expect(async () => {
      const box = (await card(page).boundingBox())!
      expect(box.width).toBe(320)
      expect(box.y).toBe(name.y + name.height + 8)
    }).toPass()
    // It has the focus itself: in the name, every key would be a letter.
    await expect(card(page)).toBeFocused()
  })

  test("Escape gives the focus back to the name; the canvas closes it too", async ({
    page,
  }) => {
    await openStudio(page)
    await openCard(page)
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    await expect(nameButton(page)).toBeFocused()

    await openCard(page)
    await page.mouse.click(800, 600)
    await expect(card(page)).toHaveCount(0)
  })

  test("a stroke closes it, and is drawn", async ({ page }) => {
    await openStudio(page)
    await openCard(page)
    await expect(undo(page)).toBeDisabled()
    await stroke(page)
    await expect(card(page)).toHaveCount(0)
    await expect(undo(page)).toBeEnabled()
  })

  test("signed out there is no sync icon, and the words and Sign in come before the pin", async ({
    page,
  }) => {
    await openStudio(page)
    await expect(page.getByTestId("sync-status")).toHaveCount(0)
    const top = page.getByTestId("edge-top")
    const lefts = []
    for (const next of [
      nameButton(page),
      top.getByText("On this device only"),
      top.getByRole("link", { name: "Sign in", exact: true }),
      top.getByRole("button", { name: /pin/i }).first(),
    ])
      lefts.push((await next.boundingBox())!.x)
    expect(lefts).toEqual(lefts.toSorted((a, b) => a - b))
  })
})

test.describe("the name", () => {
  test("signed out, it is saved on this device", async ({ page }) => {
    await openStudio(page)
    await openCard(page)
    await expect(keys(page)).toHaveCount(0)
    await nameField(page).click()
    // The click selected it all, so the first letter takes its place.
    await page.keyboard.type("Harbour  at dusk ")
    await expect(keys(page)).toHaveText(["↵Save", "EscCancel"])
    await expect(nameButton(page)).toHaveText("Untitled")

    await page.keyboard.press("Enter")
    await expect(nameButton(page)).toHaveText("Harbour at dusk")
    await expect(nameField(page)).toHaveValue("Harbour at dusk")
    await expect(nameField(page)).not.toBeFocused()
    await expect(keys(page)).toHaveCount(0)
    await expect(card(page)).toBeVisible()

    await page.reload()
    await expect(nameButton(page)).toHaveText("Harbour at dusk")
  })

  test("Escape puts the old one back, and the next closes the card", async ({
    page,
  }) => {
    await openStudio(page)
    await openCard(page)
    await nameField(page).click()
    await page.keyboard.type("Not this")
    await page.keyboard.press("Escape")
    await expect(nameField(page)).toHaveValue("Untitled")
    await expect(card(page)).toBeVisible()
    await expect(nameButton(page)).toHaveText("Untitled")
    await page.keyboard.press("Escape")
    await expect(card(page)).toHaveCount(0)
    await expect(nameButton(page)).toHaveText("Untitled")
  })

  test("clicking away saves it, a blank one is Untitled, and a long one is cut", async ({
    page,
  }) => {
    await openSignedIn(page)
    await expect(nameButton(page)).toHaveText("Harness")
    await openCard(page)
    await nameField(page).fill("Saltmarsh")
    await card(page).getByText("Pause drying").click()
    await expect(nameButton(page)).toHaveText("Saltmarsh")

    await nameField(page).fill("Low tide")
    await page.mouse.click(800, 600)
    await expect(card(page)).toHaveCount(0)
    await expect(nameButton(page)).toHaveText("Low tide")

    await openCard(page)
    await nameField(page).fill("   ")
    await nameField(page).press("Enter")
    await expect(nameButton(page)).toHaveText("Untitled")
    await expect(nameField(page)).toHaveValue("Untitled")

    await nameField(page).fill("a".repeat(130))
    await nameField(page).press("Enter")
    await expect(nameButton(page)).toHaveText("a".repeat(120))
  })

  test("the top edge has it only once it is saved", async ({ page }) => {
    await openSignedIn(page)
    await openCard(page)
    await page.evaluate(() => window.fakeDocument.setHolding(true))
    await nameField(page).fill("Saltmarsh")
    await nameField(page).press("Enter")
    await page.waitForTimeout(300)
    await expect(nameButton(page)).toHaveText("Harness")
    await expect(nameField(page)).toHaveValue("Saltmarsh")
    await page.evaluate(() => window.fakeDocument.setHolding(false))
    await expect(nameButton(page)).toHaveText("Saltmarsh")
  })

  test("one that can't be saved stays in the field, and nothing moves", async ({
    page,
  }) => {
    await openSignedIn(page)
    await openCard(page)
    await page.evaluate(() => window.fakeDocument.setFailing(true))
    const before = await card(page).boundingBox()
    const field = await nameField(page).boundingBox()
    await nameField(page).fill("Saltmarsh")
    await nameField(page).press("Enter")
    await expect(card(page).getByRole("alert")).toHaveText(notSaved)
    await expect(nameField(page)).toHaveValue("Saltmarsh")
    await expect(nameButton(page)).toHaveText("Harness")
    expect(await card(page).boundingBox()).toEqual(before)
    expect(await nameField(page).boundingBox()).toEqual(field)

    // Tried again, as it says.
    await page.evaluate(() => window.fakeDocument.setFailing(false))
    await nameField(page).press("Enter")
    await expect(nameButton(page)).toHaveText("Saltmarsh")
    await expect(card(page).getByRole("alert")).toHaveCount(0)
  })

  test("one that fails after the card has closed is said, and is still there", async ({
    page,
  }) => {
    await openSignedIn(page)
    await openCard(page)
    await page.evaluate(() => window.fakeDocument.setFailing(true))
    await nameField(page).fill("Saltmarsh")
    await page.mouse.click(800, 600)
    await expect(card(page)).toHaveCount(0)
    await expect(page.locator("[data-sonner-toast]")).toContainText(notSaved)
    await expect(nameButton(page)).toHaveText("Harness")
    await openCard(page)
    await expect(nameField(page)).toHaveValue("Saltmarsh")
    await expect(card(page).getByRole("alert")).toHaveText(notSaved)
  })

  test("signed out, one this device has no room for is not taken", async ({
    page,
  }) => {
    await openStudio(page)
    await openCard(page)
    await page.evaluate(() => {
      FileSystemFileHandle.prototype.createWritable = () =>
        Promise.reject(new DOMException("Full", "QuotaExceededError"))
    })
    await nameField(page).fill("Harbour")
    await nameField(page).press("Enter")
    await expect(card(page).getByRole("alert")).toHaveText(notSaved)
    await expect(nameField(page)).toHaveValue("Harbour")
    await expect(nameButton(page)).toHaveText("Untitled")
  })
})

test.describe("drying", () => {
  test("there is nothing to dry until there is wet paint", async ({ page }) => {
    await openStudio(page)
    await openCard(page)
    const dryNow = card(page).getByRole("button", { name: "Dry now" })
    await expect(dryNow).toHaveAttribute("aria-disabled", "true")
    await dryNow.hover()
    await expect(page.getByRole("tooltip")).toHaveText(
      "Nothing is wet · paint with a fluid brush first"
    )
    // Paused, so that it is still wet however slowly this runs.
    await card(page).getByRole("switch", { name: "Pause drying" }).click()
    await page.mouse.click(800, 600)

    const library = await openBrushLibrary(page)
    await library
      .getByRole("button", { name: "Paint with Watercolour wash", exact: true })
      .click()
    await expect(library).toHaveCount(0)
    await stroke(page)
    await openCard(page)
    await expect(dryNow).toHaveAttribute("aria-disabled", "false")
    await dryNow.click()
    await expect(dryNow).toHaveAttribute("aria-disabled", "true")
  })
})

test.describe("another piece", () => {
  const importRow = (page: Page) =>
    card(page).getByRole("button", { name: "Import a Velura backup…" })
  const newRow = (page: Page) =>
    card(page).getByRole("button", { name: "New artwork…" })
  const replaceQuestion = (page: Page, name: string) =>
    page.getByRole("alertdialog", { name: `Replace ${name}?` })
  const newQuestion = (page: Page) =>
    page.getByRole("alertdialog", { name: "Start a new artwork?" })
  const layers = (page: Page) =>
    page.locator("[data-testid^='edge-layer-Layer']")

  /** This painting as a file, from the Share & export card. */
  async function backUp(page: Page) {
    await page
      .getByRole("button", { name: "Share & export", exact: true })
      .click()
    const dialog = page.getByRole("dialog", { name: "Share & export" })
    await dialog.getByRole("radio", { name: "Velura backup" }).click()
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByRole("button", { name: /^Export Velura/ }).click(),
    ])
    const buffer = await readFile(await download.path())
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    return buffer
  }

  async function pick(page: Page, name: string, buffer: Buffer) {
    const chooser = page.waitForEvent("filechooser")
    await importRow(page).click()
    await (
      await chooser
    ).setFiles({ name, mimeType: "application/x-velura", buffer })
  }

  test("a backup asks before it takes the painting's place", async ({
    page,
  }) => {
    await openStudio(page)
    await page.getByRole("button", { name: "Add layer" }).click()
    await expect(layers(page)).toHaveCount(2)
    const backup = await backUp(page)
    await page.getByRole("button", { name: "Add layer" }).click()
    await expect(layers(page)).toHaveCount(3)
    await openCard(page)
    await nameField(page).fill("Harbour")
    await nameField(page).press("Enter")
    await expect(nameButton(page)).toHaveText("Harbour")

    await pick(page, "boats.velura", backup)
    const question = replaceQuestion(page, "Harbour")
    await expect(question).toContainText(
      "boats.velura takes this painting’s place, and undo can’t bring it back."
    )
    await expect(card(page)).toHaveCount(0)
    const keep = question.getByRole("button", { name: "Keep it" })
    await expect(keep).toBeFocused()
    await keep.click()
    await expect(question).toHaveCount(0)
    await expect(layers(page)).toHaveCount(3)
    await expect(undo(page)).toBeEnabled()

    await openCard(page)
    await pick(page, "boats.velura", backup)
    await question.getByRole("button", { name: "Replace" }).click()
    await expect(question).toHaveCount(0)
    await expect(layers(page)).toHaveCount(2)
    await expect(undo(page)).toBeDisabled()
    await expect(nameButton(page)).toHaveText("Harbour")
  })

  test("a file that can't be read says so under the row, and asks nothing", async ({
    page,
  }) => {
    await openStudio(page)
    await page.getByRole("button", { name: "Add layer" }).click()
    await openCard(page)
    await pick(page, "notes.velura", Buffer.from("not a backup"))
    const problem = card(page).getByRole("alert")
    await expect(problem).toHaveText(/ Untitled is unchanged\.$/)
    const row = (await importRow(page).boundingBox())!
    expect((await problem.boundingBox())!.y).toBeGreaterThanOrEqual(
      row.y + row.height
    )
    await expect(page.getByRole("alertdialog")).toHaveCount(0)
    await expect(layers(page)).toHaveCount(2)
    await expect(undo(page)).toBeEnabled()

    // Opened again, it is over.
    await page.keyboard.press("Escape")
    await openCard(page)
    await expect(problem).toHaveCount(0)
  })

  test("signed out, a new artwork clears this one once it is asked", async ({
    page,
  }) => {
    await openStudio(page)
    await page.getByRole("button", { name: "Add layer" }).click()
    await expect(layers(page)).toHaveCount(2)
    await openCard(page)
    await nameField(page).fill("Harbour")
    await nameField(page).press("Enter")
    await expect(nameButton(page)).toHaveText("Harbour")

    await newRow(page).focus()
    await page.keyboard.press("Enter")
    const keep = newQuestion(page).getByRole("button", { name: "Keep artwork" })
    await expect(keep).toBeFocused()
    await expect(card(page)).toHaveCount(0)
    await page.keyboard.press("Enter")
    await expect(newQuestion(page)).toHaveCount(0)
    await expect(nameButton(page)).toBeFocused()
    await expect(nameButton(page)).toHaveText("Harbour")
    await expect(layers(page)).toHaveCount(2)

    await openCard(page)
    await newRow(page).click()
    await newQuestion(page)
      .getByRole("button", { name: "Clear canvas" })
      .click()
    await expect(newQuestion(page)).toHaveCount(0)
    await expect(layers(page)).toHaveCount(1)
    await expect(nameButton(page)).toHaveText("Untitled")
    await page.reload()
    await expect(nameButton(page)).toHaveText("Untitled")
  })

  test("signed in, a new artwork is a new document, and this one stays", async ({
    page,
  }) => {
    await openSignedIn(page)
    await page.getByRole("button", { name: "Add layer" }).click()
    await openCard(page)
    await newRow(page).click()
    const dialog = page.getByRole("dialog", { name: "New document" })
    await expect(dialog).toBeVisible()
    await expect(card(page)).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(nameButton(page)).toBeFocused()
    await expect(layers(page)).toHaveCount(2)
    await expect(nameButton(page)).toHaveText("Harness")
  })
})
