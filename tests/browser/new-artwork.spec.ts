import { expect, test } from "./studio-test"

/**
 * An anonymous studio has no library to start another piece from, so its
 * document's card starts a new artwork by clearing this one, after asking
 * (document-card.spec.ts). Export is only for files out.
 */
test("an anonymous studio starts a new artwork from the document's card, not export", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-engine-status",
    "ready"
  )
  await expect(
    page.getByRole("link", { name: "Back to documents" })
  ).toHaveCount(0)

  await page
    .getByRole("button", { name: "Share & export", exact: true })
    .click()
  const exportCard = page.getByRole("dialog", {
    name: "Share & export",
    exact: true,
  })
  await expect(exportCard).toBeVisible()
  await expect(
    exportCard.getByRole("button", { name: /Clear canvas|Import/ })
  ).toHaveCount(0)
  await expect(exportCard.locator("input[type=file]")).toHaveCount(0)
  await page.keyboard.press("Escape")

  const name = page.getByRole("button", { name: "Untitled", exact: true })
  const start = page.getByRole("button", { name: "New artwork…" })
  await name.click()
  await start.click()
  const confirm = page.getByRole("alertdialog", {
    name: "Start a new artwork?",
  })
  await confirm.getByRole("button", { name: "Keep artwork" }).click()
  await expect(confirm).toBeHidden()

  await name.click()
  await start.click()
  await confirm.getByRole("button", { name: "Clear canvas" }).click()
  await expect(confirm).toBeHidden()
})
