import type { Page } from "@playwright/test"

import { expect, test } from "./studio-test"

/** The docked brush editor, which names the brush in the hand. */
function editor(page: Page) {
  return page.getByRole("region", { name: "Brush editor" })
}

/**
 * The brush library (25).
 *
 * The claims under test are the ones an artist would notice going wrong: that
 * there is something to paint with before anything is configured, that a brush
 * saved is a brush that comes back, that a built-in cannot be destroyed, and
 * that reopening a document puts the brush and size back in the hand. Storage
 * itself is covered by the store's unit tests; this is the panel over it.
 *
 * The anonymous studio is used deliberately: it is the host with no account,
 * so what passes here passes with nothing but this browser behind it.
 */

async function openLibrary(page: Page) {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.getByRole("button", { name: /^Choose brush:/ }).click()
  await expect(page.getByTestId("brush-library")).toBeVisible()
}

function library(page: Page) {
  return page.getByTestId("brush-library")
}

test("opens on a set of ready-made brushes covering common media", async ({
  page,
}) => {
  await openLibrary(page)
  for (const name of ["Pencil", "Charcoal", "Inking pen", "Airbrush", "Marker"])
    await expect(
      library(page).getByRole("button", {
        name: `Paint with ${name}`,
        exact: true,
      })
    ).toBeVisible()
})

test("shelves the brushes ported from Krita in Krita's sets", async ({
  page,
}) => {
  await openLibrary(page)
  for (const set of ["Sketch", "Ink", "Paint", "Digital", "Textures", "FX"])
    await expect(
      library(page).getByRole("heading", { name: set, exact: true })
    ).toBeVisible()
  // The ported sets open folded: sixty strokes at once is a wall.
  await library(page)
    .getByRole("button", { name: "Sketch", exact: true })
    .click()
  await library(page)
    .getByRole("button", { name: "Paint with Chalk Grainy", exact: true })
    .click()
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Brush editor" }).click()
  await expect(editor(page)).toContainText("Chalk Grainy")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: /^Choose brush:/ }).click()
  // Shipped, so there is nothing to delete.
  await expect(
    library(page).getByRole("button", {
      name: "Delete Chalk Grainy",
      exact: true,
    })
  ).toHaveCount(0)
})

test("search finds a ported brush by name and selects it", async ({ page }) => {
  await openLibrary(page)
  const chalk = library(page).getByRole("button", {
    name: "Paint with Chalk Grainy",
    exact: true,
  })
  await expect(chalk).toHaveCount(0)
  await library(page).getByLabel("Search brushes").fill("chalk gr")
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Pencil",
      exact: true,
    })
  ).toHaveCount(0)
  await chalk.click()
  // Choosing a brush puts it in the hand and closes the library.
  await expect(library(page)).toHaveCount(0)
  await page.getByRole("button", { name: "Brush editor" }).click()
  await expect(editor(page)).toContainText("Chalk Grainy")
})

test("credits are reachable from the top of the library", async ({ page }) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Show credits", exact: true })
    .click()
  await expect(
    library(page).getByRole("link", { name: "Full credits" })
  ).toBeVisible()
})

test("the studio opens with a ready-made brush already in the hand", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  // Without opening anything: the pen is on a brush from the library, not on
  // the engine's dynamics-free default.
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Brush editor" }).click()
  await expect(editor(page)).toContainText("Pencil")
  await expect(editor(page).getByText("No changes")).toBeVisible()
})

test("a built-in is picked up, and cannot be deleted", async ({ page }) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Paint with Charcoal", exact: true })
    .click()

  // The brush in the hand is the one chosen: the editor titles what it holds.
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Brush editor" }).click()
  await expect(editor(page)).toContainText("Charcoal")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: /^Choose brush:/ }).click()

  await expect(
    library(page).getByRole("button", { name: "Delete Charcoal", exact: true })
  ).toHaveCount(0)
  await expect(
    library(page).getByRole("button", {
      name: "Duplicate Charcoal",
      exact: true,
    })
  ).toBeVisible()
})

test("a brush is duplicated, renamed, and deleted", async ({ page }) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Duplicate Pencil", exact: true })
    .click()

  const copy = library(page).getByRole("button", {
    name: "Paint with Pencil copy",
    exact: true,
  })
  await expect(copy).toBeVisible()
  await library(page)
    .getByRole("button", { name: "Rename Pencil copy" })
    .click()
  const name = library(page).getByRole("textbox", {
    name: "Name of Pencil copy",
  })
  await name.fill("Sketching")
  await name.press("Enter")
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Sketching",
      exact: true,
    })
  ).toBeVisible()

  // A brush of the artist's own is theirs to remove, unlike the one it came
  // from — which is still on the shelf afterwards.
  await library(page)
    .getByRole("button", { name: "Delete Sketching", exact: true })
    .click()
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Sketching",
      exact: true,
    })
  ).toHaveCount(0)
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Pencil",
      exact: true,
    })
  ).toBeVisible()
})

test("an edited brush is saved and comes back on the next visit", async ({
  page,
}) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Paint with Marker", exact: true })
    .click()
  await page.getByRole("button", { name: /^Choose brush:/ }).click()
  await library(page).getByRole("button", { name: "Save as new" }).click()
  // A search opens every set it finds in, so the built-in and the copy both
  // show.
  await library(page)
    .getByRole("searchbox", { name: "Search brushes" })
    .fill("Marker")
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Marker",
      exact: true,
    })
  ).toHaveCount(2)

  await page.reload()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.getByRole("button", { name: /^Choose brush:/ }).click()
  await library(page)
    .getByRole("searchbox", { name: "Search brushes" })
    .fill("Marker")
  // Two: the built-in it was copied from, and the saved one, which survived
  // the reload because it is kept rather than held.
  await expect(
    library(page).getByRole("button", {
      name: "Paint with Marker",
      exact: true,
    })
  ).toHaveCount(2)
})

test("a set is made and a brush shelved in it", async ({ page }) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Duplicate Airbrush", exact: true })
    .click()
  await library(page)
    .getByRole("textbox", { name: "New set name" })
    .fill("Washes")
  await library(page).getByRole("button", { name: "Add set" }).click()
  await expect(library(page).getByText("Washes")).toBeVisible()
  await expect(library(page).getByText("Drag a brush here")).toBeVisible()
})

test("the brush and size a document was left with are restored", async ({
  page,
}) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Paint with Inking pen", exact: true })
    .click()
  await page.getByRole("button", { name: /^Size:/ }).click()
  const size = page.getByRole("slider", { name: "Size", exact: true })
  await size.focus()
  await size.press("ArrowRight")
  await size.press("ArrowRight")
  const left = await size.getAttribute("aria-valuenow")
  // The store writes once the hand has settled, so the reload waits for it.
  await page.waitForTimeout(1_500)

  await page.reload()
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.getByRole("button", { name: /^Size:/ }).click()
  await expect(
    page.getByRole("slider", { name: "Size", exact: true })
  ).toHaveAttribute("aria-valuenow", left ?? "")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Brush editor" }).click()
  await expect(editor(page)).toContainText("Inking pen")
})

test("a click on the canvas closes the library without painting", async ({
  page,
}) => {
  await openLibrary(page)
  // By attribute: while the panel is open the rest of the studio is hidden
  // from the accessibility tree, as a modal's surroundings are.
  const undo = page.locator('button[aria-label="Undo"]')
  await expect(undo).toBeDisabled()
  const canvas = (await page
    .locator('canvas[aria-label="Drawing canvas"]')
    .boundingBox())!
  const x = canvas.x + canvas.width * 0.6
  const y = canvas.y + canvas.height * 0.5
  // A hand's click: the pointer arrives over the canvas, then presses.
  const click = async () => {
    await page.mouse.move(x - 40, y - 20, { steps: 5 })
    await page.mouse.move(x, y, { steps: 10 })
    await page.mouse.down()
    await page.waitForTimeout(80)
    await page.mouse.up()
  }
  await click()
  await expect(library(page)).toBeHidden()
  // Nothing went down: no stroke to undo.
  await page.waitForTimeout(300)
  await expect(undo).toBeDisabled()

  // The next click paints, as it would have with no panel open.
  await click()
  await expect(undo).toBeEnabled()
})

test("closed by a click the trigger shows no tooltip; closed by Escape it has focus back", async ({
  page,
}) => {
  await openLibrary(page)
  const trigger = page.locator('button[aria-label^="Choose brush:"]')
  const canvas = (await page
    .locator('canvas[aria-label="Drawing canvas"]')
    .boundingBox())!
  await page.mouse.click(
    canvas.x + canvas.width * 0.6,
    canvas.y + canvas.height * 0.5
  )
  await expect(library(page)).toBeHidden()
  await page.waitForTimeout(600)
  await expect(page.getByRole("tooltip")).toHaveCount(0)
  await expect(trigger).not.toBeFocused()

  await trigger.click()
  await expect(library(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(library(page)).toBeHidden()
  await expect(trigger).toBeFocused()
})
