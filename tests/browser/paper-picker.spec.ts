import { expect, test } from "./studio-test"

/**
 * The document's paper (fluid brushes 15) as the artist chooses it: on the
 * document's card, each paper by name with a swatch of it. The engine's side,
 * what a paper does to a wash and how it is saved, is the fluid paper spec's.
 */

test("the paper is chosen on the document's card, and undo puts it back", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await page.getByRole("button", { name: "Untitled", exact: true }).click()
  const papers = page.getByRole("radiogroup", { name: "Paper" })
  const option = (name: string) => papers.getByRole("radio", { name })
  await expect(papers.getByRole("radio")).toHaveCount(3)
  for (const name of ["Hot press", "Cold press", "Rough"])
    await expect(option(name).locator("canvas")).toBeVisible()
  await expect(option("Cold press")).toBeChecked()

  await option("Rough").click()
  await expect(option("Rough")).toBeChecked()
  await expect(option("Cold press")).not.toBeChecked()

  // Past the card, which is still open beside it.
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(option("Cold press")).toBeChecked()
})
