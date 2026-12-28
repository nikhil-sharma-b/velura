import { expect, type Locator, type Page, test as base } from "@playwright/test"

/**
 * For the specs that use the studio's tools without being about how its edges
 * show them (studio-edges.spec.ts is): every edge is pinned open, as an artist
 * who wants the tools in view has it.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "velura.edges",
        JSON.stringify(["left", "top", "right", "bottom"])
      )
    })
    await provide(page)
  },
})

export { expect }

/** What the tool in the hand marks with, on the bottom edge. */
export const currentBrush = (page: Page) =>
  page.getByRole("button", { name: /^Choose (vector )?(brush|eraser):/ })

/** The short list the current brush opens, whether or not it is open. */
export const brushPicker = (page: Page) =>
  page.getByRole("dialog", { name: /^Choose an? (vector )?(brush|eraser)$/ })

/** Opens the short list of brushes, vector brushes or eraser tips. */
export async function openBrushPicker(page: Page) {
  await currentBrush(page).click()
  await expect(brushPicker(page)).toBeVisible()
  return brushPicker(page)
}

/** Opens the full library, from the last row of the picker. */
export async function openBrushLibrary(page: Page) {
  const picker = await openBrushPicker(page)
  await picker.getByRole("button", { name: "All brushes…" }).click()
  const library = page.getByRole("dialog", { name: "Brushes", exact: true })
  await expect(library).toBeVisible()
  await expect(picker).toHaveCount(0)
  return library
}

/** A set in the library's column, by its name. */
export const brushSet = (page: Page, name: string) =>
  page
    .getByTestId("brush-library")
    .getByRole("button", { name: new RegExp(`^${name}, \\d+ brush(es)?$`) })

/** Opens the menu on a brush's card in the library. */
export async function openBrushMenu(page: Page, name: string) {
  await page
    .getByTestId("brush-library")
    .getByRole("button", { name: `More for ${name}`, exact: true })
    .click()
  const menu = page.getByRole("menu", { name: `More for ${name}` })
  await expect(menu).toBeVisible()
  return menu
}

/** Does one thing to a brush from its card's menu. */
export async function fromBrushMenu(page: Page, name: string, item: string) {
  const menu = await openBrushMenu(page, name)
  await menu.getByRole("menuitem", { name: item, exact: true }).click()
  await expect(menu).toHaveCount(0)
}

/** The brush dot on the bottom edge, named by what it is set to. */
export const brushDot = (page: Page) =>
  page.getByRole("button", { name: /^Brush settings:/ })

/** The card the dot opens, whether or not it is open. */
export const brushCard = (page: Page) =>
  page.getByRole("dialog", { name: "Brush settings" })

/** Opens the brush card, which says what the tool in the hand is set to. */
export async function openBrushCard(page: Page) {
  await brushDot(page).click()
  await expect(brushCard(page)).toBeVisible()
  return brushCard(page)
}

/** Opens the brush editor, from the last row of the brush card. */
export async function openBrushEditor(page: Page) {
  const card = await openBrushCard(page)
  await card.getByRole("button", { name: "Edit brush…" }).click()
  const editor = page.getByRole("region", { name: "Brush editor" })
  await expect(editor).toBeVisible()
  // Its sliders share their names with the editor's until it has faded.
  await expect(card).toHaveCount(0)
  return editor
}

/** One of the four mediums on the editor's Rendering tab. */
export const paintChoice = (
  editor: Locator,
  name: "Dry" | "Wet" | "Fluid" | "Blot"
) =>
  editor.getByRole("radiogroup", { name: "Paint" }).getByRole("radio", { name })

/** Opens the layer sheet, in place of the layers' thumbnails. */
export async function showLayers(page: Page) {
  await page.getByRole("button", { name: "Show layers" }).click()
  await expect(page.getByRole("region", { name: "Layers" })).toBeVisible()
}

/** Closes it, for the controls it covers: undo, Export and the zoom. */
export async function hideLayers(page: Page) {
  await page.getByRole("button", { name: "Collapse layers" }).click()
  await expect(page.getByRole("region", { name: "Layers" })).toBeHidden()
}

/** Opens what can be done to one layer, from its row in the sheet. */
export async function openLayerMenu(page: Page, name: string) {
  await page.getByTestId(`layer-row-${name}`).click({ button: "right" })
  const menu = page.getByRole("menu", { name: `More for ${name}` })
  await expect(menu).toBeVisible()
  return menu
}
