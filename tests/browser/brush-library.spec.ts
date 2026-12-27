import type { Page } from "@playwright/test"

import { BUILTIN_BRUSHES } from "../../engine/brush/presets"
import { BUILTIN_VECTOR_BRUSHES } from "../../engine/brush/vector-brush"
import {
  expect,
  test,
  brushSet,
  currentBrush,
  fromBrushMenu,
  openBrushMenu,
  openBrushCard,
  openBrushEditor,
  openBrushLibrary,
} from "./studio-test"

/** The docked brush editor, which names the brush in the hand. */
function editor(page: Page) {
  return page.getByRole("region", { name: "Brush editor" })
}

/**
 * The brush library (25), one sheet for both kinds of brush (app redesign
 * code 23).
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
  await openBrushLibrary(page)
  await expect(page.getByTestId("brush-library")).toBeVisible()
}

function library(page: Page) {
  return page.getByTestId("brush-library")
}

const card = (page: Page, name: string) =>
  library(page).getByRole("button", { name: `Paint with ${name}`, exact: true })

const tab = (page: Page, name: "Raster" | "Vector") =>
  library(page).getByRole("radio", { name })

/** The brushes on show, in order. */
const names = (page: Page) =>
  library(page)
    .getByRole("button", { name: /^Paint with / })
    .evaluateAll((cards) => cards.map((card) => card.textContent))

/** A brush of each kind: whatever is true of one library is true of the other. */
const KINDS = [
  { kind: "Raster", brush: "Charcoal" },
  { kind: "Vector", brush: "Dip pen" },
] as const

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

test("one sheet switches between raster and vector brushes, each in sets with counts", async ({
  page,
}) => {
  await openLibrary(page)
  await expect(tab(page, "Raster")).toBeChecked()
  await expect(brushSet(page, "Favourites")).toHaveText("Favourites0")
  await expect(brushSet(page, "Built-in")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(card(page, "Pencil")).toHaveAttribute("aria-pressed", "true")

  await tab(page, "Vector").click()
  await expect(brushSet(page, "Built-in")).toHaveText(
    `Built-in${BUILTIN_VECTOR_BRUSHES.length}`
  )
  await expect(card(page, "Pressure")).toHaveAttribute("aria-pressed", "true")
  await expect(card(page, "Charcoal")).toHaveCount(0)
  // The switch is one control, and the arrow keys go on from where it is.
  // Held as a hand holds it: the switch follows the focus while it is down.
  await page.keyboard.press("ArrowLeft", { delay: 80 })
  await expect(tab(page, "Raster")).toBeFocused()
  await expect(card(page, "Charcoal")).toBeVisible()
})

test("a vector brush picked in the raster library's sheet takes up its tool", async ({
  page,
}) => {
  await openLibrary(page)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Show layers" }).click()
  await page.getByRole("button", { name: "Add vector layer" }).click()
  await openBrushLibrary(page)
  await expect(tab(page, "Vector")).toBeChecked()
  await card(page, "Dip pen").click()
  await expect(library(page)).toHaveCount(0)
  await expect(currentBrush(page)).toHaveAccessibleName(
    "Choose vector brush: Dip pen"
  )
})

test("shelves the brushes ported from Krita under Krita's sets' names", async ({
  page,
}) => {
  await openLibrary(page)
  for (const set of ["Sketch", "Ink", "Paint", "Digital", "Textures", "FX"])
    await expect(
      library(page).getByRole("heading", { name: set, exact: true })
    ).toBeVisible()
  await card(page, "Chalk Grainy").click()
  await openBrushEditor(page)
  await expect(editor(page)).toContainText("Chalk Grainy")
  await page.keyboard.press("Escape")

  // Opened again, the sheet is where the brush in the hand is.
  await openBrushLibrary(page)
  await expect(card(page, "Chalk Grainy")).toBeInViewport()
})

for (const { kind, brush } of KINDS) {
  test(`${kind}: a search spans every set, which are out of reach until it clears`, async ({
    page,
  }) => {
    await openLibrary(page)
    await tab(page, kind).click()
    await fromBrushMenu(page, brush, "Duplicate")
    await expect(brushSet(page, "My brushes")).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    const search = library(page).getByRole("searchbox", {
      name: "Search brushes",
    })
    await search.fill(brush.toUpperCase())
    await expect(card(page, brush)).toBeVisible()
    await expect(card(page, `${brush} copy`)).toBeVisible()
    await expect(card(page, "Marker")).toHaveCount(0)
    await expect(library(page).getByText("Searching all sets")).toBeVisible()
    for (const set of ["Favourites", "Built-in", "My brushes"]) {
      await expect(brushSet(page, set)).toBeDisabled()
      await expect(brushSet(page, set)).toHaveAttribute("aria-pressed", "false")
    }

    await search.fill("zxq")
    await expect(library(page)).toContainText("No brushes match “zxq”")
    await expect(library(page)).toContainText(
      "Search looks in every set. Try a shorter name."
    )

    await library(page).getByRole("button", { name: "Clear search" }).click()
    await expect(search).toBeFocused()
    await expect(brushSet(page, "My brushes")).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await expect(brushSet(page, "Built-in")).toBeEnabled()
    expect(await names(page)).toEqual([`${brush} copy`])
  })

  test(`${kind}: a shipped brush's menu stars and duplicates it, and no more`, async ({
    page,
  }) => {
    await openLibrary(page)
    await tab(page, kind).click()
    const menu = await openBrushMenu(page, brush)
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Add to Favourites",
      "Duplicate",
    ])
    await menu.getByRole("menuitem", { name: "Duplicate" }).click()

    // The copy is the artist's, in the hand, and in view in its set.
    await expect(card(page, `${brush} copy`)).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    const own = await openBrushMenu(page, `${brush} copy`)
    await expect(own.getByRole("menuitem")).toHaveText([
      "Add to Favourites",
      "Duplicate",
      "Rename",
      ...(kind === "Vector" ? ["Edit…"] : []),
      "Move to set…No other set",
      "Delete…",
    ])
  })

  test(`${kind}: favourites are starred from the card or its menu, and kept`, async ({
    page,
  }) => {
    await openLibrary(page)
    await tab(page, kind).click()
    await library(page)
      .getByRole("button", { name: `Add to Favourites: ${brush}`, exact: true })
      .click()
    await expect(brushSet(page, "Favourites")).toHaveText("Favourites1")
    await fromBrushMenu(page, "Marker", "Add to Favourites")
    await expect(brushSet(page, "Favourites")).toHaveText("Favourites2")

    await page.reload()
    await openLibrary(page)
    // One kind's favourites are not the other's.
    await tab(page, kind === "Raster" ? "Vector" : "Raster").click()
    await expect(brushSet(page, "Favourites")).toHaveText("Favourites0")
    await tab(page, kind).click()
    await brushSet(page, "Favourites").click()
    expect(await names(page)).toEqual([brush, "Marker"])

    await fromBrushMenu(page, brush, "Remove from Favourites")
    expect(await names(page)).toEqual(["Marker"])
    await brushSet(page, "Built-in").click()
    await expect(card(page, brush)).toBeVisible()
  })

  test(`${kind}: a brush is renamed on its card, moved to a set, and deleted once that is sure`, async ({
    page,
  }) => {
    await openLibrary(page)
    await tab(page, kind).click()
    await fromBrushMenu(page, brush, "Duplicate")
    await fromBrushMenu(page, `${brush} copy`, "Rename")
    const name = library(page).getByRole("textbox", {
      name: `Name of ${brush} copy`,
    })
    await expect(name).toBeFocused()
    await name.fill("Not this")
    await page.keyboard.press("Escape")
    await expect(card(page, `${brush} copy`)).toBeFocused()
    await fromBrushMenu(page, `${brush} copy`, "Rename")
    await name.fill("Sketching")
    await name.press("Enter")
    await expect(card(page, "Sketching")).toBeVisible()

    await library(page).getByRole("button", { name: "New set…" }).click()
    await library(page).getByRole("textbox", { name: "New set" }).fill("Inks")
    await page.keyboard.press("Enter")
    await expect(brushSet(page, "Inks")).toHaveAttribute("aria-pressed", "true")
    await expect(library(page)).toContainText("Nothing in “Inks” yet")
    await brushSet(page, "My brushes").click()
    await openBrushMenu(page, "Sketching")
    await page.getByRole("menuitem", { name: "Move to set…" }).click()
    await page.getByRole("menuitem", { name: "Inks", exact: true }).click()
    await expect(brushSet(page, "Inks")).toHaveText("Inks1")
    await brushSet(page, "Inks").click()

    await page.reload()
    await openLibrary(page)
    await tab(page, kind).click()
    await expect(brushSet(page, "My brushes")).toHaveCount(0)
    await brushSet(page, "Inks").click()
    await expect(card(page, "Sketching")).toBeVisible()

    await fromBrushMenu(page, "Sketching", "Delete…")
    const asks = page.getByRole("alertdialog", { name: "Delete Sketching?" })
    await asks.getByRole("button", { name: "Keep it" }).click()
    await expect(asks).toHaveCount(0)
    await expect(card(page, "Sketching")).toBeVisible()
    await fromBrushMenu(page, "Sketching", "Delete…")
    await asks.getByRole("button", { name: "Delete brush" }).click()
    await expect(card(page, "Sketching")).toHaveCount(0)
    await brushSet(page, "Built-in").click()
    // The set went with its last brush.
    await expect(brushSet(page, "Inks")).toHaveCount(0)
    await expect(card(page, brush)).toBeVisible()
  })
}

test("a new set needs a name, and not one the library has already", async ({
  page,
}) => {
  await openLibrary(page)
  await library(page).getByRole("button", { name: "New set…" }).click()
  const name = library(page).getByRole("textbox", { name: "New set" })
  const add = library(page).getByRole("button", { name: "Add set" })
  await expect(name).toBeFocused()
  await expect(name).toHaveAccessibleDescription("Enter a name to add a set.")
  await expect(add).toBeDisabled()
  for (const taken of ["Built-in", "wet", " Favourites "]) {
    await name.fill(taken)
    await expect(name).toHaveAccessibleDescription(
      "This name belongs to a built-in set."
    )
    await expect(add).toBeDisabled()
  }
  await name.fill("Washes")
  await expect(name).toHaveAccessibleDescription("")
  await add.click()
  await expect(brushSet(page, "Washes")).toBeFocused()
  await expect(brushSet(page, "Washes")).toHaveText("Washes0")
})

test("a brush is dragged to a set, and to a place in its own", async ({
  page,
}) => {
  await openLibrary(page)
  for (const name of ["Charcoal", "Marker"]) {
    await brushSet(page, "Built-in").click()
    await fromBrushMenu(page, name, "Duplicate")
    await expect(card(page, `${name} copy`)).toBeVisible()
  }
  expect(await names(page)).toEqual(["Charcoal copy", "Marker copy"])
  await card(page, "Marker copy").dragTo(card(page, "Charcoal copy"))
  await expect.poll(() => names(page)).toEqual(["Marker copy", "Charcoal copy"])

  await library(page).getByRole("button", { name: "New set…" }).click()
  await library(page).getByRole("textbox", { name: "New set" }).fill("Dry")
  await page.keyboard.press("Enter")
  await brushSet(page, "My brushes").click()
  await card(page, "Charcoal copy").dragTo(brushSet(page, "Dry"))
  await expect(brushSet(page, "Dry")).toHaveText("Dry1")
  expect(await names(page)).toEqual(["Marker copy"])
})

test("the set on show stays when the brush in the hand leaves it", async ({
  page,
}) => {
  await openLibrary(page)
  for (const name of ["Charcoal", "Marker", "Airbrush"]) {
    await brushSet(page, "Built-in").click()
    await fromBrushMenu(page, name, "Duplicate")
    await expect(card(page, `${name} copy`)).toBeVisible()
  }
  await library(page).getByRole("button", { name: "New set…" }).click()
  await library(page).getByRole("textbox", { name: "New set" }).fill("Dry")
  await page.keyboard.press("Enter")
  await brushSet(page, "My brushes").click()
  await fromBrushMenu(page, "Charcoal copy", "Duplicate")
  await card(page, "Charcoal copy").dragTo(brushSet(page, "Dry"))
  await expect(brushSet(page, "Dry")).toHaveText("Dry1")

  // Opened again it is on this set for the brush in it, and nobody chose it.
  await card(page, "Airbrush copy").click()
  await openBrushLibrary(page)
  await openBrushMenu(page, "Airbrush copy")
  await page.getByRole("menuitem", { name: "Move to set…" }).click()
  await page.getByRole("menuitem", { name: "Dry", exact: true }).click()
  await expect(brushSet(page, "Dry")).toHaveText("Dry2")
  await expect(card(page, "Marker copy")).toBeVisible()

  await card(page, "Marker copy").click()
  await openBrushLibrary(page)
  await fromBrushMenu(page, "Marker copy", "Delete…")
  await page.getByRole("button", { name: "Delete brush" }).click()
  await expect(card(page, "Marker copy")).toHaveCount(0)
  await expect(brushSet(page, "My brushes")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
})

test("one Escape does one thing", async ({ page }) => {
  await openLibrary(page)
  const search = library(page).getByRole("searchbox")
  await search.fill("ink")
  await library(page).getByRole("button", { name: "New set…" }).click()
  await page.keyboard.press("Escape")
  await expect(
    library(page).getByRole("button", { name: "New set…" })
  ).toBeFocused()
  await expect(search).toHaveValue("ink")
  await page.keyboard.press("Escape")
  await expect(search).toHaveValue("")
  await page.keyboard.press("Escape")
  await expect(library(page)).toHaveCount(0)
})

test("brushes, sets and vector brushes saved before the libraries were one are still there", async ({
  page,
}) => {
  const brush = BUILTIN_BRUSHES[0]
  const solid = BUILTIN_VECTOR_BRUSHES[0]
  // As this browser held them: raster brushes in sets, vector ones in a list.
  await page.addInitScript(
    ([raster, vector]) => {
      if (localStorage.getItem("velura.brushes")) return
      localStorage.setItem("velura.brushes", raster)
      localStorage.setItem("velura.vector-brushes", vector)
    },
    [
      JSON.stringify({
        brushes: [
          { id: "a", name: "Old ink", set: "My inks", order: 0, brush },
          { id: "b", name: "Pebbles", set: "Imported", order: 0, brush },
          { id: "c", name: "Loose", set: "My brushes", order: 0, brush },
        ],
        textures: [],
      }),
      JSON.stringify([{ ...solid, id: "v", name: "Old nib" }]),
    ] as const
  )
  await openLibrary(page)
  for (const [set, name] of [
    ["Imported", "Pebbles"],
    ["My inks", "Old ink"],
    ["My brushes", "Loose"],
  ]) {
    await brushSet(page, set).click()
    expect(await names(page)).toEqual([name])
  }
  await tab(page, "Vector").click()
  await brushSet(page, "My brushes").click()
  expect(await names(page)).toEqual(["Old nib"])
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
  await openBrushEditor(page)
  await expect(editor(page)).toContainText("Pencil")
  await expect(editor(page).getByTestId("brush-standing")).toHaveText(
    "Built-in"
  )
})

test("the brush and size a document was left with are restored", async ({
  page,
}) => {
  await openLibrary(page)
  await library(page)
    .getByRole("button", { name: "Paint with Inking pen", exact: true })
    .click()
  await openBrushCard(page)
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
  await openBrushCard(page)
  await expect(
    page.getByRole("slider", { name: "Size", exact: true })
  ).toHaveAttribute("aria-valuenow", left ?? "")
  await page.keyboard.press("Escape")
  await openBrushEditor(page)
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
  // Beside the library, which is in the middle, and clear of the left edge.
  const x = canvas.x + 105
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
  const trigger = currentBrush(page)
  const canvas = (await page
    .locator('canvas[aria-label="Drawing canvas"]')
    .boundingBox())!
  await page.mouse.click(canvas.x + 105, canvas.y + canvas.height * 0.5)
  await expect(library(page)).toBeHidden()
  await page.waitForTimeout(600)
  await expect(page.getByRole("tooltip")).toHaveCount(0)
  await expect(trigger).not.toBeFocused()

  await openBrushLibrary(page)
  await page.keyboard.press("Escape")
  await expect(library(page)).toBeHidden()
  await expect(trigger).toBeFocused()
})
